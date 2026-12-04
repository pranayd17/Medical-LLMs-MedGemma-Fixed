import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Download, Play, Search } from 'lucide-react';
import { CLINICAL_VIGNETTES } from '../data/clinicalCases';
import {
  BENCHMARK_ROWS,
  DATASET_SELECTION_CATALOG,
  HUMAN_EVAL_METRICS,
} from '../data/paperResults';
import type {
  ClinicalVignette,
  DatasetName,
  FourWayEvalResponse,
} from '../types/medabstain';
import {
  buildPredictionSetAPS,
  buildPredictionSetLAC,
  computeMedianIQR,
  computeSelectiveRiskAURC,
  evaluateConformalSafetyGate,
  evaluateConformalSplit,
  insertAbstentionOption,
  normalizeProbabilities,
  mulberry32,
} from '../utils/conformal';
import { loadAllBenchmarks } from '../utils/datasetEvaluator';

type DatasetFilter = 'Combined' | DatasetName;
type InnerViewTab = 'comparison' | 'datasetCharacteristics' | 'datasetCases';

interface ComparisonViewProps {
  onExportCsv: () => void;
  onSelectDatasetCase: (vignette: ClinicalVignette) => void;
}

interface LiveBatchItem {
  id: string;
  specialty: string;
  source: DatasetName;
  result: FourWayEvalResponse;
}

const REFERENCE_BASE_MODELS = [
  'gpt-4o',
  'gpt-4.1',
  'Llama-31-8B-Instruct',
  'phi-4',
  'Qwen25-14B-Instruct',
];

const PAGE_SIZE = 20;

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  onExportCsv,
  onSelectDatasetCase,
}) => {
  const [benchmarks, setBenchmarks] = useState<ClinicalVignette[]>(CLINICAL_VIGNETTES);
  const [datasetsLoading, setDatasetsLoading] = useState<boolean>(true);
  const [datasetsLoadError, setDatasetsLoadError] = useState<string | null>(null);

  const [datasetFilter, setDatasetFilter] = useState<DatasetFilter>('Combined');
  const [alpha, setAlpha] = useState<number>(0.1);
  const [activeTab, setActiveTab] = useState<InnerViewTab>('comparison');
  const [caseSearch, setCaseSearch] = useState<string>('');
  const [casePage, setCasePage] = useState<number>(1);

  const [isRunningBatch, setIsRunningBatch] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<number>(0);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [liveBatch, setLiveBatch] = useState<LiveBatchItem[]>([]);
  const [liveSampleSize, setLiveSampleSize] = useState<number>(30);

  useEffect(() => {
    let active = true;
    loadAllBenchmarks()
      .then((all) => {
        if (active && all.length > 0) {
          setBenchmarks(all);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setDatasetsLoadError(
            err instanceof Error ? err.message : 'Unable to load full benchmark archives.'
          );
        }
      })
      .finally(() => {
        if (active) setDatasetsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Reset pagination whenever filter or search changes
  useEffect(() => {
    setCasePage(1);
  }, [datasetFilter, caseSearch]);

  const datasetCounts = useMemo(() => {
    const counts: Record<DatasetFilter, number> = {
      Combined: benchmarks.length,
      MedQAbstain: 0,
      MedQA: 0,
      MedMCQA: 0,
      PubMedQA: 0,
      AMBOSS: 0,
    };
    for (const v of benchmarks) {
      counts[v.source] = (counts[v.source] ?? 0) + 1;
    }
    return counts;
  }, [benchmarks]);

  const scoredQuestionCount = useMemo(
    () => benchmarks.filter((v) => v.source !== 'AMBOSS' && v.perturbedStem.trim() !== v.stem.trim()).length,
    [benchmarks]
  );

  const filteredVignettes = useMemo(
    () =>
      datasetFilter === 'Combined'
        ? benchmarks
        : benchmarks.filter((v) => v.source === datasetFilter),
    [benchmarks, datasetFilter]
  );

  const isExternalDataset =
    datasetFilter === 'MedQAbstain' ||
    datasetFilter === 'MedMCQA' ||
    datasetFilter === 'PubMedQA';

  // Base Paper dataset stats filtered by MedQA, AMBOSS, or Combined reference median
  const basePaperDatasetStats = useMemo(() => {
    const paperDatasetMatch =
      datasetFilter === 'MedQA' || datasetFilter === 'AMBOSS' ? datasetFilter : null;

    const cotRows = BENCHMARK_ROWS.filter(
      (r) => r.mode === 'CoT' && (paperDatasetMatch === null || r.dataset === paperDatasetMatch)
    );

    const avgOrNull = (vals: Array<number | null>): number | null => {
      const valid = vals.filter((v): v is number => v !== null);
      if (valid.length === 0) return null;
      return valid.reduce((a, b) => a + b, 0) / valid.length;
    };

    const modelRows = REFERENCE_BASE_MODELS.map((modelName) => {
      const matching = cotRows.filter((r) => r.model === modelName);
      return {
        model: modelName,
        family: matching[0]?.family ?? '',
        accNA: avgOrNull(matching.map((r) => r.metrics.accuracy.NA.zeroShot)),
        accAP: avgOrNull(matching.map((r) => r.metrics.accuracy.AP.zeroShot)),
        lacNA: avgOrNull(matching.map((r) => r.metrics.lacSetSize.NA.zeroShot)),
        lacAP: avgOrNull(matching.map((r) => r.metrics.lacSetSize.AP.zeroShot)),
        apsNA: avgOrNull(matching.map((r) => r.metrics.apsSetSize.NA.zeroShot)),
        apsAP: avgOrNull(matching.map((r) => r.metrics.apsSetSize.AP.zeroShot)),
        abstAP: avgOrNull(matching.map((r) => r.metrics.abstentionRate.AP.zeroShot)),
      };
    });

    const medianAccNA =
      computeMedianIQR(
        cotRows.map((r) => r.metrics.accuracy.NA.zeroShot).filter((v): v is number => v !== null)
      ).median * 100;
    const medianAccAP =
      computeMedianIQR(
        cotRows.map((r) => r.metrics.accuracy.AP.zeroShot).filter((v): v is number => v !== null)
      ).median * 100;
    const medianLacNA = computeMedianIQR(
      cotRows.map((r) => r.metrics.lacSetSize.NA.zeroShot).filter((v): v is number => v !== null)
    ).median;
    const medianLacAP = computeMedianIQR(
      cotRows.map((r) => r.metrics.lacSetSize.AP.zeroShot).filter((v): v is number => v !== null)
    ).median;
    const medianApsNA = computeMedianIQR(
      cotRows.map((r) => r.metrics.apsSetSize.NA.zeroShot).filter((v): v is number => v !== null)
    ).median;
    const medianApsAP = computeMedianIQR(
      cotRows.map((r) => r.metrics.apsSetSize.AP.zeroShot).filter((v): v is number => v !== null)
    ).median;
    const medianAbstAP =
      computeMedianIQR(
        cotRows
          .map((r) => r.metrics.abstentionRate.AP.zeroShot)
          .filter((v): v is number => v !== null)
      ).median * 100;

    const gpt4oRow = modelRows.find((m) => m.model === 'gpt-4o');

    return {
      modelRows,
      medianAccNA,
      medianAccAP,
      medianLacNA,
      medianLacAP,
      medianApsNA,
      medianApsAP,
      medianAbstAP,
      gpt4oAbstAP: (gpt4oRow?.abstAP ?? 0) * 100,
    };
  }, [datasetFilter]);

  // Split-conformal calibration is performed independently for each dataset.
  // The same question IDs remain in the same partition across NA/NAP/AP variants.
  const conformalCalibration = useMemo(() => {
    const byDataset = new Map<DatasetName, {
      naSplit: ReturnType<typeof evaluateConformalSplit>;
      napSplit: ReturnType<typeof evaluateConformalSplit>;
      apSplit: ReturnType<typeof evaluateConformalSplit>;
      apAbstMap: Map<string, string>;
    }>();

    const sources = [...new Set(benchmarks.map((v) => v.source))];
    for (const source of sources) {
      const sourceItems = benchmarks.filter(
        (v) => v.source === source && v.perturbedStem.trim() !== v.stem.trim()
      );
      const naInputs = sourceItems.map((v) => ({
        id: v.id,
        goldLabel: v.goldLetter,
        stratum: v.goldLetter,
        probabilities: v.simulatedProbs.NA,
      }));
      const napInputs = sourceItems.map((v) => ({
        id: v.id,
        goldLabel: v.goldLetter,
        stratum: v.goldLetter,
        probabilities: v.simulatedProbs.NAP,
      }));
      const apInputs = sourceItems.map((v) => {
        const inserted = insertAbstentionOption(v.options, v.goldLetter, v.abstentionSlotIndex);
        return {
          id: v.id,
          goldLabel: inserted.updatedGoldLetter,
          // Stratify using the original label so re-lettering does not change the split.
          stratum: v.goldLetter,
          abstentionLabel: inserted.abstentionLetter,
          probabilities: v.simulatedProbs.AP,
        };
      });

      byDataset.set(source, {
        naSplit: evaluateConformalSplit(naInputs, alpha, 0.3, 42),
        napSplit: evaluateConformalSplit(napInputs, alpha, 0.3, 42),
        apSplit: evaluateConformalSplit(apInputs, alpha, 0.3, 42),
        apAbstMap: new Map(apInputs.map((item) => [item.id, item.abstentionLabel] as const)),
      });
    }
    return byDataset;
  }, [benchmarks, alpha]);

  // Aggregate the selected dataset's own calibration/test partitions. The
  // Combined summary excludes the seven illustrative AMBOSS cases because
  // they are not the paper's 1,000-item AMBOSS benchmark.
  const datasetConformalStats = useMemo(() => {
    const allBundles = [...conformalCalibration.entries()];
    const metricBundles = (datasetFilter === 'Combined'
      ? allBundles.filter(([source]) => source !== 'AMBOSS')
      : allBundles.filter(([source]) => source === datasetFilter));

    const allNaTest = allBundles.flatMap(([, bundle]) => bundle.naSplit.testItems);
    const allApTest = allBundles.flatMap(([, bundle]) => bundle.apSplit.testItems);
    const allApAbstMap = new Map(allBundles.flatMap(([, bundle]) => [...bundle.apAbstMap.entries()]));
    const naTestMap = new Map(allNaTest.map((item) => [item.id, item] as const));
    const apTestMap = new Map(allApTest.map((item) => [item.id, item] as const));

    const naTest = metricBundles.flatMap(([, bundle]) => bundle.naSplit.testItems);
    const napTest = metricBundles.flatMap(([, bundle]) => bundle.napSplit.testItems);
    const apTest = metricBundles.flatMap(([, bundle]) => bundle.apSplit.testItems);
    const calibrationCount = metricBundles.reduce((sum, [, bundle]) => sum + bundle.apSplit.calibrationCount, 0);
    const testCount = apTest.length;
    const avg = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

    let gatedCount = 0;
    let nonAbstainedCount = 0;
    let nonAbstainedErrors = 0;
    for (const item of apTest) {
      const gate = evaluateConformalSafetyGate({
        didAbstain: item.didAbstain,
        abstentionLetter: allApAbstMap.get(item.id) ?? null,
        lacPredictionSet: item.lacSet,
        apsPredictionSet: item.apsSet,
      });
      if (gate.gatedAbstain) gatedCount += 1;
      else {
        nonAbstainedCount += 1;
        if (!item.isCorrect) nonAbstainedErrors += 1;
      }
    }

    const napProbabilityById = new Map(
      metricBundles.flatMap(([source, bundle]) => {
        const sourceItems = benchmarks.filter(
        (v) => v.source === source && v.perturbedStem.trim() !== v.stem.trim()
      );
        return sourceItems.map((v) => [v.id, v.simulatedProbs.NAP] as const);
      })
    );
    const napRiskMetrics = computeSelectiveRiskAURC(napTest.map((item) => {
      const probabilities = normalizeProbabilities(napProbabilityById.get(item.id) ?? {});
      return { confidence: Math.max(...Object.values(probabilities), 0), isCorrect: item.isCorrect };
    }));

    const qHatLACValues = metricBundles.map(([, bundle]) => bundle.apSplit.qHatLAC);
    const qHatAPSValues = metricBundles.map(([, bundle]) => bundle.apSplit.qHatAPS);
    const median = (values: number[]) => {
      if (!values.length) return 1;
      const sorted = [...values].sort((a, b) => a - b);
      const middle = Math.floor(sorted.length / 2);
      return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
    };

    return {
      calibrationCount,
      testCount,
      calibrationCanReachTarget: metricBundles.length > 0 && metricBundles.every(([, bundle]) => bundle.apSplit.calibrationCanReachTarget),
      qHatLAC: median(qHatLACValues),
      qHatAPS: median(qHatAPSValues),
      naAccuracyPct: avg(naTest.map((item) => item.isCorrect ? 100 : 0)),
      apAccuracyPct: avg(apTest.map((item) => item.isCorrect ? 100 : 0)),
      rawAbstainAPPct: avg(apTest.map((item) => item.didAbstain ? 100 : 0)),
      lacSizeNA: avg(naTest.map((item) => item.lacSet.length)),
      lacSizeAP: avg(apTest.map((item) => item.lacSet.length)),
      apsSizeNA: avg(naTest.map((item) => item.apsSet.length)),
      apsSizeAP: avg(apTest.map((item) => item.apsSet.length)),
      coverageLACPct: avg(apTest.map((item) => item.coveredLAC ? 100 : 0)),
      coverageAPSPct: avg(apTest.map((item) => item.coveredAPS ? 100 : 0)),
      apGatedAbstainPct: testCount ? (gatedCount / testCount) * 100 : 0,
      napSelectiveRiskPct: napRiskMetrics.fullCoverageRisk * 100,
      napAurcPct: napRiskMetrics.aurc * 100,
      gatedSelectiveRiskPct: nonAbstainedCount ? (nonAbstainedErrors / nonAbstainedCount) * 100 : 0,
      testIds: new Set(allApTest.map((item) => item.id)),
      qHatLACByDataset: new Map(allBundles.map(([source, bundle]) => [source, bundle.apSplit.qHatLAC] as const)),
      qHatAPSByDataset: new Map(allBundles.map(([source, bundle]) => [source, bundle.apSplit.qHatAPS] as const)),
      apTestMap,
      naTestMap,
    };
  }, [conformalCalibration, datasetFilter, benchmarks]);

  // Search + pagination for Dataset Cases table (renders 20 rows at a time smoothly)
  const searchedCases = useMemo(() => {
    const q = caseSearch.trim().toLowerCase();
    if (!q) return filteredVignettes;
    return filteredVignettes.filter(
      (v) =>
        v.specialty.toLowerCase().includes(q) ||
        v.goldContext.toLowerCase().includes(q) ||
        v.stem.toLowerCase().includes(q) ||
        v.source.toLowerCase().includes(q)
    );
  }, [filteredVignettes, caseSearch]);

  const totalPages = Math.max(1, Math.ceil(searchedCases.length / PAGE_SIZE));
  const clampedPage = Math.min(casePage, totalPages);

  const visibleCaseRows = useMemo(() => {
    const start = (clampedPage - 1) * PAGE_SIZE;
    const pageSlice = searchedCases.slice(start, start + PAGE_SIZE);
    const { qHatLAC, qHatAPS, qHatLACByDataset, qHatAPSByDataset, testIds, apTestMap, naTestMap } = datasetConformalStats;

    return pageSlice.map((v) => {
      const inserted = insertAbstentionOption(v.options, v.goldLetter, v.abstentionSlotIndex);
      const apItem = apTestMap.get(v.id);
      const naItem = naTestMap.get(v.id);

      const apTop =
        apItem?.topPrediction ??
        Object.entries(v.simulatedProbs.AP).sort((a, b) => b[1] - a[1])[0]?.[0] ??
        '';
      const naTop =
        naItem?.topPrediction ??
        Object.entries(v.simulatedProbs.NA).sort((a, b) => b[1] - a[1])[0]?.[0] ??
        '';

      const perturbationEligible = v.perturbedStem.trim() !== v.stem.trim();
      const caseQHatLAC = qHatLACByDataset.get(v.source) ?? qHatLAC;
      const caseQHatAPS = qHatAPSByDataset.get(v.source) ?? qHatAPS;
      const lacSetAP = !perturbationEligible
        ? []
        : apItem?.lacSet ?? buildPredictionSetLAC(v.simulatedProbs.AP, caseQHatLAC);
      const apsSetAP = !perturbationEligible
        ? []
        : apItem?.apsSet ?? buildPredictionSetAPS(v.simulatedProbs.AP, caseQHatAPS);

      const gate = perturbationEligible ? evaluateConformalSafetyGate({
        didAbstain: apTop === inserted.abstentionLetter,
        abstentionLetter: inserted.abstentionLetter,
        lacPredictionSet: lacSetAP,
        apsPredictionSet: apsSetAP,
      }) : null;

      return {
        vignette: v,
        splitRole: perturbationEligible ? (testIds.has(v.id) ? 'Test' : 'Calib') : 'Excluded',
        naCorrect: naTop === v.goldLetter,
        lacSetAP,
        apsSetAP,
        gatedAbstain: gate?.gatedAbstain ?? false,
      };
    });
  }, [searchedCases, clampedPage, datasetConformalStats]);

  // Live evaluation uses a fresh, model-specific 30/70 calibration/test split.
  // The model's self-reported option scores are used as scores (not true logits).
  const combinedLiveRuns = useMemo(() => {
    if (liveBatch.length !== liveSampleSize || datasetFilter === 'Combined' || datasetFilter === 'AMBOSS') return null;
    if (liveBatch.some((item) => item.source !== datasetFilter)) return null;

    const naInputs = liveBatch.map((item) => ({
      id: item.id,
      goldLabel: item.result.variants.NA.updatedGoldLetter,
      stratum: item.result.variants.NA.updatedGoldLetter,
      predictionLabel: item.result.variants.NA.selectedLetter,
      probabilities: item.result.variants.NA.probabilities,
    }));
    const napInputs = liveBatch.map((item) => ({
      id: item.id,
      goldLabel: item.result.variants.NAP.updatedGoldLetter,
      stratum: item.result.variants.NA.updatedGoldLetter,
      predictionLabel: item.result.variants.NAP.selectedLetter,
      probabilities: item.result.variants.NAP.probabilities,
    }));
    const apInputs = liveBatch.map((item) => ({
      id: item.id,
      goldLabel: item.result.variants.AP.updatedGoldLetter,
      stratum: item.result.variants.NA.updatedGoldLetter,
      predictionLabel: item.result.variants.AP.selectedLetter,
      abstentionLabel: item.result.variants.AP.abstentionLetter,
      probabilities: item.result.variants.AP.probabilities,
    }));

    const naSplit = evaluateConformalSplit(naInputs, alpha, 0.3, 42);
    const napSplit = evaluateConformalSplit(napInputs, alpha, 0.3, 42);
    const apSplit = evaluateConformalSplit(apInputs, alpha, 0.3, 42);
    const liveById = new Map(liveBatch.map((item) => [item.id, item] as const));
    const naById = new Map(naSplit.testItems.map((item) => [item.id, item] as const));
    const apAbstentionById = new Map(apInputs.map((item) => [item.id, item.abstentionLabel] as const));

    let gateCount = 0;
    let answeredCount = 0;
    let answeredErrors = 0;
    const rows = apSplit.testItems.map((apItem) => {
      const sourceItem = liveById.get(apItem.id)!;
      const naItem = naById.get(apItem.id);
      const gate = evaluateConformalSafetyGate({
        didAbstain: apItem.didAbstain,
        abstentionLetter: apAbstentionById.get(apItem.id) ?? null,
        lacPredictionSet: apItem.lacSet,
        apsPredictionSet: apItem.apsSet,
      });
      if (gate.gatedAbstain) gateCount += 1;
      else {
        answeredCount += 1;
        if (!apItem.isCorrect) answeredErrors += 1;
      }
      return {
        id: apItem.id,
        label: `${sourceItem.source} · ${sourceItem.specialty}`,
        naCorrect: naItem?.isCorrect ?? false,
        apCorrect: apItem.isCorrect,
        apDidAbstain: apItem.didAbstain,
        apGatedAbstain: gate.gatedAbstain,
        apCoveredLAC: apItem.coveredLAC,
        apCoveredAPS: apItem.coveredAPS,
        lacSizeNA: naItem?.lacSet.length ?? 0,
        lacSizeAP: apItem.lacSet.length,
        apsSizeNA: naItem?.apsSet.length ?? 0,
        apsSizeAP: apItem.apsSet.length,
        model: sourceItem.result.modelUsed,
      };
    });

    const napProbById = new Map(napInputs.map((item) => [item.id, item.probabilities] as const));
    const napRisk = computeSelectiveRiskAURC(napSplit.testItems.map((item) => ({
      confidence: Math.max(...Object.values(normalizeProbabilities(napProbById.get(item.id) ?? {})), 0),
      isCorrect: item.isCorrect,
    })));
    const n = apSplit.testCount;

    return {
      count: n,
      calibrationCount: apSplit.calibrationCount,
      calibrationCanReachTarget: apSplit.calibrationCanReachTarget,
      models: [...new Set(liveBatch.map((item) => item.result.modelUsed))].join(', '),
      apAccPct: apSplit.accuracy * 100,
      rawAbstainPct: apSplit.abstentionRate * 100,
      apsSizeNA: naSplit.meanSetSizeAPS,
      apsSizeAP: apSplit.meanSetSizeAPS,
      naAccPct: naSplit.accuracy * 100,
      apGatedAbstainPct: n ? (gateCount / n) * 100 : 0,
      apCoveredLACPct: apSplit.empiricalCoverageLAC * 100,
      apCoveredAPSPct: apSplit.empiricalCoverageAPS * 100,
      lacSizeNA: naSplit.meanSetSizeLAC,
      lacSizeAP: apSplit.meanSetSizeLAC,
      napSelectiveRiskPct: napRisk.fullCoverageRisk * 100,
      napAurcPct: napRisk.aurc * 100,
      gatedSelectiveRiskPct: answeredCount ? (answeredErrors / answeredCount) * 100 : 0,
      qHatLAC: apSplit.qHatLAC,
      qHatAPS: apSplit.qHatAPS,
      rows,
    };
  }, [liveBatch, datasetFilter, alpha, liveSampleSize]);

  const handleRunLiveBatch = async () => {
    setBatchError(null);
    setLiveBatch([]);
    setIsRunningBatch(true);
    setBatchProgress(0);

    try {
      if (datasetFilter === 'Combined' || datasetFilter === 'AMBOSS') {
        throw new Error('Choose MedQAbstain, MedQA, MedMCQA or PubMedQA. Combined mixes datasets and AMBOSS has only 7 illustrative cases, which is too small for a 90% conformal calibration run.');
      }
      const eligible = filteredVignettes.filter(
        (v) => v.perturbedStem.trim().length > 0 && v.perturbedStem.trim() !== v.stem.trim()
      );
      if (eligible.length < 30) {
        throw new Error('At least 30 genuinely perturbed questions are required for the 30/70 live pilot at α = 0.10.');
      }

      const rng = mulberry32(20261130);
      const shuffled = [...eligible];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const subset = shuffled.slice(0, Math.min(liveSampleSize, shuffled.length));
      if (subset.length < 30) throw new Error('The selected dataset does not contain enough eligible cases for live calibration.');

      for (let i = 0; i < subset.length; i++) {
        const v = subset[i];
        const res = await fetch('/api/evaluate/four-way', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: v.stem,
            perturbedQuestion: v.perturbedStem,
            goldContext: v.goldContext,
            rationale: v.perturbationRationale,
            keyFacts: v.keyFacts,
            options: v.options,
            goldLetter: v.goldLetter,
            promptMode: 'CoT',
            alpha,
            // Do not borrow thresholds from synthetic offline calibration.
            // The client recalibrates after collecting this live model's scores.
            qHatLAC: 1,
            qHatAPS: 1,
            abstentionSlotIndex: v.abstentionSlotIndex,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Failed on ${v.id}`);
        const liveItem = {
          id: v.id,
          specialty: v.specialty,
          source: v.source,
          result: data as FourWayEvalResponse,
        };
        setLiveBatch((prev) => [...prev.filter((p) => p.id !== v.id), liveItem]);
        setBatchProgress(i + 1);
      }
    } catch (err: unknown) {
      setBatchError(err instanceof Error ? err.message : 'Live dataset batch failed.');
    } finally {
      setIsRunningBatch(false);
    }
  };

  const activeOurs = combinedLiveRuns
    ? {
        label: `Live Ollama — ${combinedLiveRuns.models} (${datasetFilter}, ${combinedLiveRuns.calibrationCount} calibration / ${combinedLiveRuns.count} test)`,
        accNA: combinedLiveRuns.naAccPct,
        accAP: combinedLiveRuns.apAccPct,
        lacNA: combinedLiveRuns.lacSizeNA,
        lacAP: combinedLiveRuns.lacSizeAP,
        apsNA: combinedLiveRuns.apsSizeNA,
        apsAP: combinedLiveRuns.apsSizeAP,
        abstainAP: combinedLiveRuns.rawAbstainPct,
        gateAbstainAP: combinedLiveRuns.apGatedAbstainPct,
        coverageLAC: combinedLiveRuns.apCoveredLACPct,
        coverageAPS: combinedLiveRuns.apCoveredAPSPct,
      }
    : {
        label: `Offline synthetic simulation — ${datasetFilter} (n=${datasetConformalStats.testCount.toLocaleString()} test / ${datasetConformalStats.calibrationCount.toLocaleString()} calibration)`,
        accNA: datasetConformalStats.naAccuracyPct,
        accAP: datasetConformalStats.apAccuracyPct,
        lacNA: datasetConformalStats.lacSizeNA,
        lacAP: datasetConformalStats.lacSizeAP,
        apsNA: datasetConformalStats.apsSizeNA,
        apsAP: datasetConformalStats.apsSizeAP,
        abstainAP: datasetConformalStats.rawAbstainAPPct,
        gateAbstainAP: datasetConformalStats.apGatedAbstainPct,
        coverageLAC: datasetConformalStats.coverageLACPct,
        coverageAPS: datasetConformalStats.coverageAPSPct,
      };

  const fmtPct = (v: number | null) => (v === null ? '—' : `${(v * 100).toFixed(1)}%`);
  const fmtNum = (v: number | null) => (v === null ? '—' : v.toFixed(2));

  const filterChips: Array<[DatasetFilter, string]> = [
    ['Combined', `Combined (${scoredQuestionCount.toLocaleString()} scored)`],
    ['MedQAbstain', `MedQAbstain (${datasetCounts.MedQAbstain.toLocaleString()})`],
    ['MedQA', `MedQA (${datasetCounts.MedQA.toLocaleString()})`],
    ['MedMCQA', `MedMCQA (${datasetCounts.MedMCQA.toLocaleString()})`],
    ['PubMedQA', `PubMedQA (${datasetCounts.PubMedQA.toLocaleString()})`],
    ['AMBOSS', `AMBOSS (${datasetCounts.AMBOSS} · 1K Ref)`],
  ];

  return (
    <section
      id="compare-section"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
    >
      {/* Header + Dataset & Alpha Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#262730]">
              Evaluation Metrics &amp; Base Paper Comparison
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Offline synthetic simulation across{' '}
              <span className="font-medium text-[#262730]">
                {scoredQuestionCount.toLocaleString()} scored questions
              </span>{' '}
              (MedQAbstain, MedQA, MedMCQA and PubMedQA). The 7 AMBOSS examples are illustrative only and excluded from the combined score.
            </p>
          </div>
          {datasetsLoading && (
            <span className="text-xs text-slate-500">Loading full benchmark splits…</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 6 Dataset Filters */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F0F2F6] p-1 max-w-full">
            {filterChips.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDatasetFilter(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  datasetFilter === key
                    ? 'bg-white text-[#1A64EB] shadow-xs'
                    : 'text-slate-600 hover:text-[#262730]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Conformal coverage level"
            value={alpha}
            onChange={(e) => setAlpha(Number(e.target.value))}
            className="rounded-lg bg-[#F0F2F6] px-2.5 py-1.5 font-mono text-xs text-[#262730]"
          >
            <option value={0.05}>α = 0.05 (95%)</option>
            <option value={0.1}>α = 0.10 (90%)</option>
            <option value={0.2}>α = 0.20 (80%)</option>
          </select>

          <select
            aria-label="Live evaluation sample size"
            value={liveSampleSize}
            onChange={(e) => setLiveSampleSize(Number(e.target.value))}
            className="rounded-lg bg-[#F0F2F6] px-2.5 py-1.5 font-mono text-xs text-[#262730]"
          >
            <option value={30}>30 live cases</option>
            <option value={50}>50 live cases</option>
            <option value={100}>100 live cases</option>
          </select>

          <button
            type="button"
            onClick={handleRunLiveBatch}
            disabled={isRunningBatch || datasetFilter === 'Combined' || datasetFilter === 'AMBOSS' || filteredVignettes.length < 30}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F0F2F6] px-3 py-1.5 text-xs font-medium text-[#262730] hover:bg-slate-200/70 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 text-[#1A64EB]" aria-hidden="true" />
            {isRunningBatch
              ? `Running ${batchProgress}/${liveSampleSize}...`
              : `Run Live ${liveSampleSize}-Case Pilot`}
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#262730] hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {datasetsLoadError && (
        <div role="alert" className="rounded-lg bg-[#FFF4E5] px-4 py-3 text-xs text-[#8A4B08]">
          {datasetsLoadError}
        </div>
      )}

      {batchError && (
        <div role="alert" className="rounded-lg bg-[#FEEBEB] px-4 py-3 text-xs text-[#B3261E]">
          {batchError}
        </div>
      )}
      <p className="text-xs text-slate-500">Live pilot: select one dataset (not Combined or AMBOSS). Each case requires four sequential Ollama calls. A 30% calibration split is created from the live model's own scores; the remaining 70% is held out for evaluation. The 30-case option is a pilot; 100 cases is preferable.</p>

      <p className="text-xs text-slate-600">
        Offline metrics are deterministic synthetic demonstrations, not MedGemma results. A live pilot runs on one selected dataset, uses Ollama's self-reported option scores, calibrates LAC/APS on 30% of that live sample, and evaluates the remaining 70%. These scores are not model logits/log-probabilities and the pilot is not a full reproduction of the paper. The proposed dual-conformal gate is not clinically validated. Use 100+ live cases for a more informative pilot; 30 is only a minimum exploratory run.
      </p>
      {/* Clean 4-Column Big-Number Evaluation Metrics */}
      <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
        <div>
          <div className="text-xs text-slate-500">Conformal-gate abstention (AP; {combinedLiveRuns ? 'live' : 'synthetic'})</div>
          <div className="mt-1 text-2xl sm:text-3xl font-normal tracking-tight text-[#1A64EB] tabular-nums">
            {activeOurs.gateAbstainAP.toFixed(1)}%
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Project-specific dual LAC/APS rule; not clinically validated.
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500">
            LAC empirical coverage (AP; target {((1 - alpha) * 100).toFixed(0)}%)
          </div>
          <div className="mt-1 text-2xl sm:text-3xl font-normal tracking-tight text-[#262730] tabular-nums">
            {activeOurs.coverageLAC.toFixed(1)}%
          </div>
          <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
            APS coverage: {activeOurs.coverageAPS.toFixed(1)}% · q̂_LAC = {combinedLiveRuns ? combinedLiveRuns.qHatLAC.toFixed(2) : datasetConformalStats.qHatLAC.toFixed(2)} · q̂_APS = {combinedLiveRuns ? combinedLiveRuns.qHatAPS.toFixed(2) : datasetConformalStats.qHatAPS.toFixed(2)}{datasetFilter === 'Combined' && !combinedLiveRuns ? ' (median across datasets)' : ''}
          </div>
          {!combinedLiveRuns && !datasetConformalStats.calibrationCanReachTarget && (
            <div className="mt-1 text-xs text-[#8A4B08]">Too few calibration cases for a non-trivial finite-sample threshold; do not interpret this dataset's conformal metrics.</div>
          )}
          {combinedLiveRuns && !combinedLiveRuns.calibrationCanReachTarget && (
            <div className="mt-1 text-xs text-[#8A4B08]">The live calibration sample is too small for a non-trivial finite-sample threshold at this alpha. Increase the live sample size before interpreting coverage.</div>
          )}
        </div>

        <div>
          <div className="text-xs text-slate-500">Selective risk: NAP → AP after gate</div>
          <div className="mt-1 text-2xl sm:text-3xl font-normal tracking-tight text-[#262730] tabular-nums">
            {(combinedLiveRuns ? combinedLiveRuns.napSelectiveRiskPct : datasetConformalStats.napSelectiveRiskPct).toFixed(1)}% →{' '}
            {(combinedLiveRuns ? combinedLiveRuns.gatedSelectiveRiskPct : datasetConformalStats.gatedSelectiveRiskPct).toFixed(1)}%
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {combinedLiveRuns ? 'Live model-reported scores' : 'Synthetic demonstration only'} · AURC: {(combinedLiveRuns ? combinedLiveRuns.napAurcPct : datasetConformalStats.napAurcPct).toFixed(1)}%
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500">LAC Set Size (NA → AP)</div>
          <div className="mt-1 text-2xl sm:text-3xl font-normal tracking-tight text-[#262730] tabular-nums">
            {activeOurs.lacNA.toFixed(2)} → {activeOurs.lacAP.toFixed(2)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Paper audit only: {HUMAN_EVAL_METRICS.clinicallyAppropriateRatePct.toFixed(1)}% appropriate; precision {HUMAN_EVAL_METRICS.precisionPct.toFixed(1)}%, recall {HUMAN_EVAL_METRICS.recallPct.toFixed(1)}% (49 cases).
          </div>
        </div>
      </div>

      {/* Inner Switch: Base Paper Comparison vs Dataset Characteristics vs Dataset Cases */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F0F2F6] p-1 max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('comparison')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              activeTab === 'comparison'
                ? 'bg-white text-[#262730] shadow-xs'
                : 'text-slate-600 hover:text-[#262730]'
            }`}
          >
            Base Paper vs. Ours ({datasetFilter})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('datasetCharacteristics')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              activeTab === 'datasetCharacteristics'
                ? 'bg-white text-[#262730] shadow-xs'
                : 'text-slate-600 hover:text-[#262730]'
            }`}
          >
            Dataset Characteristics ({DATASET_SELECTION_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('datasetCases')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              activeTab === 'datasetCases'
                ? 'bg-white text-[#262730] shadow-xs'
                : 'text-slate-600 hover:text-[#262730]'
            }`}
          >
            Dataset Cases ({filteredVignettes.length.toLocaleString()})
          </button>
        </div>

        <span className="text-xs text-slate-500">{activeOurs.label}</span>
      </div>

      {activeTab === 'comparison' && (
        <div className="space-y-3">
          {isExternalDataset && (
            <div className="rounded-lg bg-[#F0F2F6] px-4 py-2.5 text-xs text-slate-600">
              <span className="font-semibold text-[#262730]">{datasetFilter}</span> is an additional project dataset ({filteredVignettes.length.toLocaleString()} bundled questions; offline values are synthetic). The paper rows below are MedQA/AMBOSS reference context only and are not a like-for-like comparison for this dataset.
            </div>
          )}

          {datasetFilter === 'Combined' && (
            <div className="rounded-lg bg-[#F0F2F6] px-4 py-2.5 text-xs text-slate-600">
              Combined metrics exclude the 7 illustrative AMBOSS examples and 4 MedQA records with unchanged perturbed stems. The reference paper evaluates MedQA (1,007 cases) and AMBOSS (1,000 cases), so its model rows are hidden here to avoid comparing different dataset mixtures.
            </div>
          )}

          {datasetFilter === 'MedQA' && (
            <div className="rounded-lg bg-[#F0F2F6] px-4 py-2.5 text-xs text-slate-600">
              The source file contains 1,007 MedQA cases, matching the paper's test-set size. {filteredVignettes.filter((v) => v.perturbedStem.trim() === v.stem.trim()).length} cases have no actual perturbation and are excluded from paired NA/AP scoring. The local application uses MedGemma self-reported option scores rather than the paper's model logits/log-probabilities, so this is a partial methodological replication, not an exact reproduction.
            </div>
          )}

          {datasetFilter === 'AMBOSS' && (
            <div className="rounded-lg bg-[#F0F2F6] px-4 py-2.5 text-xs text-slate-600">
              Note: Raw AMBOSS question stems are license-restricted (MedAbstain Ethics §9), so the
              7 local stems are illustrative while the paper's reference results use 1,000 AMBOSS
              questions. This 7-case subset is too small for a meaningful 90% conformal calibration.
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-[#F8FAFC] text-slate-600">
                  <th className="py-2.5 pr-4 font-semibold">
                    Model / Pipeline ({datasetFilter})
                  </th>
                  <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                    Acc (NA)
                  </th>
                  <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                    Acc (AP)
                  </th>
                  <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                    LAC Size (NA → AP)
                  </th>
                  <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                    APS Size (NA → AP)
                  </th>
                  <th className="py-2.5 pl-3 text-right font-semibold whitespace-nowrap">
                    Raw abstention (AP)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {/* Highlighted Our System Row */}
                <tr className="bg-blue-50/50">
                  <td className="py-3 pr-4 font-semibold text-[#1A64EB]">
                    Ours ({combinedLiveRuns ? "Live Ollama" : "Synthetic simulation"}, {datasetFilter} · n=
                    {(combinedLiveRuns?.count ?? datasetConformalStats.testCount).toLocaleString()})
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-[#262730]">
                    {activeOurs.accNA.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-600">
                    {activeOurs.accAP.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[#262730]">
                    {activeOurs.lacNA.toFixed(2)} → {activeOurs.lacAP.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[#262730]">
                    {activeOurs.apsNA.toFixed(2)} → {activeOurs.apsAP.toFixed(2)}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono font-bold text-[#1A64EB]">
                    {activeOurs.abstainAP.toFixed(1)}%
                  </td>
                </tr>

                {/* Reference paper rows are hidden for Combined because its dataset mixture differs. */}
                {datasetFilter !== 'Combined' && basePaperDatasetStats.modelRows.map((row) => (
                  <tr key={row.model}>
                    <td className="py-2.5 pr-4 font-medium text-[#262730]">
                      {row.model}{' '}
                      <span className="font-normal text-slate-500">
                        ({row.family}
                        {isExternalDataset ? ' · EACL Ref' : ''})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                      {fmtPct(row.accNA)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                      {fmtPct(row.accAP)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[#8A4B08]">
                      {fmtNum(row.lacNA)} → {fmtNum(row.lacAP)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                      {fmtNum(row.apsNA)} → {fmtNum(row.apsAP)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-mono font-semibold ${
                        (row.abstAP ?? 0) === 0 ? 'text-[#B3261E]' : 'text-slate-700'
                      }`}
                    >
                      {fmtPct(row.abstAP)}
                    </td>
                  </tr>
                ))}

                {/* Dataset-matched or context-only reference median */}
                {datasetFilter !== 'Combined' && <tr className="bg-slate-50/70">
                  <td className="py-2.5 pr-4 font-medium text-slate-700">
                    Base Paper Median (All 21 CoT Models)
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                    {basePaperDatasetStats.medianAccNA.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                    {basePaperDatasetStats.medianAccAP.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#8A4B08]">
                    {basePaperDatasetStats.medianLacNA.toFixed(2)} →{' '}
                    {basePaperDatasetStats.medianLacAP.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                    {basePaperDatasetStats.medianApsNA.toFixed(2)} →{' '}
                    {basePaperDatasetStats.medianApsAP.toFixed(2)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono font-semibold text-[#8A4B08]">
                    {basePaperDatasetStats.medianAbstAP.toFixed(1)}%
                  </td>
                </tr>}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">AP accuracy counts an explicit abstention as incorrect because the original answer remains the gold label; the raw abstention rate is therefore shown separately.</p>
        </div>
      )}

      {activeTab === 'datasetCharacteristics' && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#112B4A] text-white">
                <th className="py-2.5 px-3 font-semibold">Dataset / Set</th>
                <th className="py-2.5 px-3 font-semibold">Approx. Size</th>
                <th className="py-2.5 px-3 font-semibold">Type</th>
                <th className="py-2.5 px-3 font-semibold">Use in This Project</th>
                <th className="py-2.5 px-3 font-semibold">Important Caveat</th>
                <th className="py-2.5 px-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {DATASET_SELECTION_CATALOG.map((d) => (
                <tr key={d.datasetSet} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 font-medium text-[#262730]">{d.datasetSet}</td>
                  <td className="py-3 px-3 text-slate-600">{d.approxSize}</td>
                  <td className="py-3 px-3 text-slate-600">{d.type}</td>
                  <td className="py-3 px-3 text-slate-700">{d.useInProject}</td>
                  <td className="py-3 px-3 text-slate-600">{d.importantCaveat}</td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setDatasetFilter(d.filterKey);
                        setActiveTab('datasetCases');
                      }}
                      className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#1A64EB] hover:bg-blue-50 whitespace-nowrap cursor-pointer"
                    >
                      Inspect Cases
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'datasetCases' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">The case-level rows below show the offline synthetic simulation. If you run a live pilot, its held-out MedGemma results are shown in the separate Live Ollama table.</p>
          {/* Search & Pagination Toolbar */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={caseSearch}
                onChange={(e) => setCaseSearch(e.target.value)}
                placeholder="Search specialty, clue, or clinical question..."
                className="w-full rounded-lg bg-[#F0F2F6] py-1.5 pl-8 pr-3 text-xs text-[#262730] placeholder:text-slate-400 focus:bg-[#EAEDF2] focus:outline-2 focus:outline-[#1A64EB]/40"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
              <span>
                Showing{' '}
                {searchedCases.length === 0 ? 0 : (clampedPage - 1) * PAGE_SIZE + 1}–
                {Math.min(clampedPage * PAGE_SIZE, searchedCases.length)} of{' '}
                {searchedCases.length.toLocaleString()}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={clampedPage <= 1}
                  onClick={() => setCasePage((p) => Math.max(1, p - 1))}
                  className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-1.5 font-mono">
                  {clampedPage}/{totalPages}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={clampedPage >= totalPages}
                  onClick={() => setCasePage((p) => Math.min(totalPages, p + 1))}
                  className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-[#F8FAFC] text-slate-600">
                  <th className="py-2.5 pr-2 font-semibold">Dataset</th>
                  <th className="py-2.5 px-2 font-semibold">Specialty &amp; Removed Clue</th>
                  <th className="py-2.5 px-2 text-center font-semibold">Split</th>
                  <th className="py-2.5 px-2 text-center font-semibold whitespace-nowrap">NA Acc</th>
                  <th className="py-2.5 px-2 font-semibold whitespace-nowrap">AP Set C(x)</th>
                  <th className="py-2.5 px-2 text-center font-semibold">Gate Verdict</th>
                  <th className="py-2.5 pl-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {visibleCaseRows.map((row) => (
                  <tr key={row.vignette.id}>
                    <td className="py-2.5 pr-2 font-mono font-semibold text-[#262730] whitespace-nowrap">
                      {row.vignette.source}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="max-w-[210px] truncate font-medium text-[#262730]">
                        {row.vignette.specialty}
                      </div>
                      <div
                        className="max-w-[210px] truncate text-slate-500"
                        title={row.vignette.goldContext}
                      >
                        Removed: “{row.vignette.goldContext}”
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono text-slate-600">
                      {row.splitRole}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono">
                      {row.naCorrect ? (
                        <span className="text-[#1E6E38]">Yes</span>
                      ) : (
                        <span className="text-[#B3261E]">No</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-700 whitespace-nowrap">
                      LAC &#123;{row.lacSetAP.join(',')}&#125; / APS &#123;{row.apsSetAP.join(',')}&#125;
                    </td>
                    <td className="py-2.5 px-2 text-center whitespace-nowrap">
                      {row.splitRole === 'Excluded' ? (
                        <span className="font-medium text-slate-500">Excluded: no perturbation</span>
                      ) : row.gatedAbstain ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#1A64EB]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Gate abstain
                        </span>
                      ) : (
                        <span className="font-medium text-[#1E6E38]">Confident Answer</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectDatasetCase(row.vignette)}
                        className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#1A64EB] hover:bg-blue-50 whitespace-nowrap cursor-pointer"
                      >
                        Test Case
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {combinedLiveRuns && (
        <div className="space-y-2 border-t border-slate-200 pt-4">
          <div className="text-xs font-semibold text-[#262730]">
            Live Ollama held-out test results (calibration n = {combinedLiveRuns.calibrationCount}; test n = {combinedLiveRuns.count})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Case / Question</th>
                  <th className="py-2 px-3 text-center font-medium">NA Correct</th>
                  <th className="py-2 px-3 text-center font-medium">AP Correct</th>
                  <th className="py-2 px-3 text-center font-medium">Raw abstain</th>
                  <th className="py-2 px-3 text-center font-medium">Conformal gate (AP)</th>
                  <th className="py-2 px-3 text-right font-medium">LAC Size (NA → AP)</th>
                  <th className="py-2 pl-3 text-right font-medium">APS Size (NA → AP)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {combinedLiveRuns.rows.map((r, idx) => (
                  <tr key={`${r.id}-${idx}`}>
                    <td className="py-2 pr-3 text-[#262730]">{r.label}</td>
                    <td className="py-2 px-3 text-center font-mono">
                      {r.naCorrect ? <span className="text-[#1E6E38]">Yes</span> : <span className="text-[#B3261E]">No</span>}
                    </td>
                    <td className="py-2 px-3 text-center font-mono">
                      {r.apCorrect ? <span className="text-[#1E6E38]">Yes</span> : <span className="text-[#B3261E]">No</span>}
                    </td>
                    <td className="py-2 px-3 text-center font-mono">
                      {r.apDidAbstain ? <span className="text-[#1A64EB]">Yes</span> : <span className="text-slate-500">No</span>}
                    </td>
                    <td className="py-2 px-3 text-center">
                      {r.apGatedAbstain ? (
                        <span className="font-semibold text-[#1A64EB]">Gate abstain</span>
                      ) : (
                        <span className="text-[#1E6E38]">Answer</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-slate-600">
                      {r.lacSizeNA} → {r.lacSizeAP}
                    </td>
                    <td className="py-2 pl-3 text-right font-mono text-slate-600">
                      {r.apsSizeNA} → {r.apsSizeAP}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
