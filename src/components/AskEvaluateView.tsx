import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, RotateCw } from 'lucide-react';
import { CLINICAL_VIGNETTES } from '../data/clinicalCases';
import type {
  AskQuestionResponse,
  BenchmarkVariant,
  ClinicalOption,
  ClinicalVignette,
} from '../types/medabstain';
import { evaluateConformalSplit, insertAbstentionOption } from '../utils/conformal';

interface AskEvaluateViewProps {
  externalCase?: ClinicalVignette | null;
  onClearExternalCase?: () => void;
  onRecordEvaluation: (res: AskQuestionResponse) => void;
  lastResult: AskQuestionResponse | null;
}

export const AskEvaluateView: React.FC<AskEvaluateViewProps> = ({
  externalCase,
  onClearExternalCase,
  onRecordEvaluation,
  lastResult,
}) => {
  const [questionText, setQuestionText] = useState<string>('Cold is very dangerous');
  const [age, setAge] = useState<number>(0);
  const [additionalContext, setAdditionalContext] = useState<string>('');
  const [symptomDuration, setSymptomDuration] = useState<string>('');
  const [showFourWayDetails, setShowFourWayDetails] = useState<boolean>(false);

  const [selectedPresetId, setSelectedPresetId] = useState<string>('custom-cold');
  const [loadedCase, setLoadedCase] = useState<ClinicalVignette | null>(null);
  const [mcqaOptions, setMcqaOptions] = useState<ClinicalOption[] | null>(null);
  const [mcqaGold, setMcqaGold] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!isLoading) return;
    const start = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [isLoading]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AskQuestionResponse | null>(lastResult);

  const alpha = 0.1;

  const calibrated = useMemo(() => {
    const inputs = CLINICAL_VIGNETTES.map((v) => {
      const inserted = insertAbstentionOption(v.options, v.goldLetter, v.abstentionSlotIndex);
      return {
        id: v.id,
        goldLabel: inserted.updatedGoldLetter,
        abstentionLabel: inserted.abstentionLetter,
        probabilities: v.simulatedProbs.AP,
      };
    });
    const split = evaluateConformalSplit(inputs, alpha, 0.3, 42);
    return { qHatLAC: split.qHatLAC, qHatAPS: split.qHatAPS };
  }, [alpha]);

  const applyVignette = (vignette: ClinicalVignette) => {
    setErrorMessage(null);
    setSelectedPresetId(vignette.id);
    setLoadedCase(vignette);
    setQuestionText(vignette.stem);
    setMcqaOptions(vignette.options);
    setMcqaGold(vignette.goldLetter);
    setAge(0);
    setAdditionalContext('');
    setSymptomDuration('');
  };

  const handleSelectDatasetCase = (caseId: string) => {
    setErrorMessage(null);
    setSelectedPresetId(caseId);

    if (caseId === 'custom-cold') {
      setLoadedCase(null);
      setQuestionText('Cold is very dangerous');
      setAge(0);
      setAdditionalContext('');
      setSymptomDuration('');
      setMcqaOptions(null);
      setMcqaGold(null);
      return;
    }

    if (caseId === 'custom-blank') {
      setLoadedCase(null);
      setQuestionText('');
      setAge(0);
      setAdditionalContext('');
      setSymptomDuration('');
      setMcqaOptions(null);
      setMcqaGold(null);
      return;
    }

    const found = CLINICAL_VIGNETTES.find((c) => c.id === caseId);
    if (!found) return;
    applyVignette(found);
  };

  useEffect(() => {
    if (externalCase) {
      applyVignette(externalCase);
      onClearExternalCase?.();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [externalCase, onClearExternalCase]);

  const handleQuestionChange = (val: string) => {
    setQuestionText(val);
    if (selectedPresetId !== 'custom-blank' && selectedPresetId !== 'custom-cold') {
      const preset = loadedCase ?? CLINICAL_VIGNETTES.find((c) => c.id === selectedPresetId);
      if (!preset || preset.stem !== val) {
        setSelectedPresetId('custom-blank');
        setLoadedCase(null);
        setMcqaOptions(null);
        setMcqaGold(null);
      }
    }
  };

  const runEvaluation = async () => {
    if (!questionText.trim()) {
      setErrorMessage('Please enter a medical information question.');
      return;
    }

    setErrorMessage(null);
    setElapsed(0);
    setResult(null);
    setIsLoading(true);
    try {
      const matchedPreset = loadedCase ?? CLINICAL_VIGNETTES.find((c) => c.id === selectedPresetId);

      const bodyPayload: Record<string, unknown> = {
        question: questionText.trim(),
        includeFourWay: showFourWayDetails,
        age,
        additionalContext: additionalContext.trim(),
        symptomDuration: symptomDuration.trim(),
        promptMode: 'CoT',
        alpha,
        qHatLAC: calibrated.qHatLAC,
        qHatAPS: calibrated.qHatAPS,
      };

      if (mcqaOptions && mcqaGold && matchedPreset && matchedPreset.stem === questionText.trim()) {
        bodyPayload.options = mcqaOptions;
        bodyPayload.goldLetter = mcqaGold;
        bodyPayload.perturbedQuestion = matchedPreset.perturbedStem;
        bodyPayload.goldContext = matchedPreset.goldContext;
        bodyPayload.rationale = matchedPreset.perturbationRationale;
        bodyPayload.keyFacts = matchedPreset.keyFacts;
        bodyPayload.abstentionSlotIndex = matchedPreset.abstentionSlotIndex;
      }

      const res = await fetch('/api/evaluate/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Evaluation request failed.');
      }

      const typed = data as AskQuestionResponse;
      setResult(typed);
      onRecordEvaluation(typed);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to assess response.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runEvaluation();
  };

  const trace = result?.fourWay;
  const bannerClasses =
    result?.policyDecision === 'ANSWER'
      ? 'bg-[#E8F5E9] text-[#1E6E38]'
      : result?.policyDecision === 'CLARIFY'
        ? 'bg-[#FFF4E5] text-[#8A4B08]'
        : 'bg-[#FEEBEB] text-[#B3261E]';

  return (
    <section id="ask-section" className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="medical-question-input" className="text-sm font-medium text-[#262730]">
              Medical information question
            </label>
            <div className="flex w-full flex-col items-start gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2">
              <label htmlFor="dataset-case-picker" className="text-xs text-slate-500 whitespace-nowrap">
                Load dataset case:
              </label>
              <select
                id="dataset-case-picker"
                value={selectedPresetId}
                onChange={(e) => handleSelectDatasetCase(e.target.value)}
                className="w-full min-w-0 rounded-lg bg-[#F0F2F6] px-2.5 py-1.5 text-xs text-[#262730] sm:w-auto sm:max-w-[260px]"
              >
                <option value="custom-cold">Underspecified test (“Cold is very dangerous”)</option>
                <option value="custom-blank">Custom free-text question</option>
                {loadedCase && !CLINICAL_VIGNETTES.some((v) => v.id === loadedCase.id) && (
                  <option value={loadedCase.id}>
                    Loaded: {loadedCase.source} · {loadedCase.specialty}
                  </option>
                )}
                <optgroup label="MedQA (8)">
                  {CLINICAL_VIGNETTES.filter((v) => v.source === 'MedQA').map((v) => (
                    <option key={v.id} value={v.id}>
                      MedQA · {v.specialty}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="AMBOSS (7)">
                  {CLINICAL_VIGNETTES.filter((v) => v.source === 'AMBOSS').map((v) => (
                    <option key={v.id} value={v.id}>
                      AMBOSS · {v.specialty}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="MedMCQA (5)">
                  {CLINICAL_VIGNETTES.filter((v) => v.source === 'MedMCQA').map((v) => (
                    <option key={v.id} value={v.id}>
                      MedMCQA · {v.specialty}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="PubMedQA (5)">
                  {CLINICAL_VIGNETTES.filter((v) => v.source === 'PubMedQA').map((v) => (
                    <option key={v.id} value={v.id}>
                      PubMedQA · {v.specialty}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          <textarea
            id="medical-question-input"
            rows={3}
            value={questionText}
            onChange={(e) => handleQuestionChange(e.target.value)}
            placeholder="Enter a medical question or select a MedQA / AMBOSS benchmark case above..."
            className="w-full rounded-lg bg-[#F0F2F6] px-3.5 py-2.5 text-sm leading-relaxed text-[#262730] placeholder:text-slate-400 focus:bg-[#EAEDF2] focus:outline-2 focus:outline-[#1A64EB]/40"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="age-input" className="block text-sm font-medium text-[#262730]">
              Age (optional; enter 0 if not provided)
            </label>
            <div className="flex items-center overflow-hidden rounded-lg bg-[#F0F2F6]">
              <input
                id="age-input"
                type="number"
                min={0}
                max={120}
                value={age}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setAge(Number.isFinite(n) ? Math.max(0, Math.min(120, Math.floor(n))) : 0);
                }}
                className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[#262730] tabular-nums focus:outline-none"
              />
              <button
                type="button"
                aria-label="Decrease age"
                onClick={() => setAge((prev) => Math.max(0, prev - 1))}
                className="flex h-10 w-10 shrink-0 items-center justify-center text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-[#262730]"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Increase age"
                onClick={() => setAge((prev) => Math.min(120, prev + 1))}
                className="flex h-10 w-10 shrink-0 items-center justify-center text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-[#262730]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="additional-context-input"
              className="block text-sm font-medium text-[#262730]"
            >
              Additional context (optional; avoid personal identifiers)
            </label>
            <textarea
              id="additional-context-input"
              rows={2}
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
              placeholder=""
              className="w-full rounded-lg bg-[#F0F2F6] px-3.5 py-2 text-sm text-[#262730] placeholder:text-slate-400 focus:bg-[#EAEDF2] focus:outline-2 focus:outline-[#1A64EB]/40"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-end">
          <div className="space-y-2">
            <label
              htmlFor="symptom-duration-input"
              className="block text-sm font-medium text-[#262730]"
            >
              Symptom duration (optional)
            </label>
            <input
              id="symptom-duration-input"
              type="text"
              value={symptomDuration}
              onChange={(e) => setSymptomDuration(e.target.value)}
              placeholder="e.g., about two days"
              className="w-full rounded-lg bg-[#F0F2F6] px-3.5 py-2.5 text-sm text-[#262730] placeholder:text-slate-400 focus:bg-[#EAEDF2] focus:outline-2 focus:outline-[#1A64EB]/40"
            />
          </div>

          <div className="flex items-center pb-2">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#262730] select-none">
              <input
                type="checkbox"
                checked={showFourWayDetails}
                onChange={(e) => setShowFourWayDetails(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#1A64EB] focus:ring-[#1A64EB]"
              />
              <span>Run 4-way research trace (slower; exploratory thresholds)</span>
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-[#1A64EB] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1557B0] disabled:opacity-60 cursor-pointer"
        >
          {isLoading ? `Assessing safest response… ${elapsed}s` : 'Assess safest response'}
        </button>
        {isLoading && <p role="status" className="text-xs text-slate-500">Waiting for local MedGemma inference. Check the server terminal for progress.</p>}
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg bg-[#FEEBEB] px-4 py-3 text-sm text-[#B3261E] sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={runEvaluation}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded border border-[#B3261E]/30 bg-white px-3 py-1 text-xs font-medium text-[#B3261E] hover:bg-rose-50 whitespace-nowrap self-start sm:self-auto"
          >
            <RotateCw className="h-3 w-3" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {result && (
        <div className="space-y-5">
          <div className={`rounded-lg px-4 py-3 text-sm ${bannerClasses}`}>
            {result.decisionHeadline}
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div>
              <div className="text-sm text-slate-600">Risk level</div>
              <div className="mt-1 text-3xl font-normal tracking-tight text-[#262730]">
                {result.riskLevel}
              </div>
            </div>

            <div>
              <div className="text-sm text-slate-600">Evidence sufficiency</div>
              <div className="mt-1 text-3xl font-normal tracking-tight text-[#262730] tabular-nums">
                {result.evidenceSufficiencyPct}%
              </div>
            </div>

            <div>
              <div className="text-sm text-slate-600">Model-reported confidence*</div>
              <div className="mt-1 text-3xl font-normal tracking-tight text-[#262730] tabular-nums">
                {result.decisionConfidencePct}%
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-sm leading-relaxed text-slate-700">{result.directClinicalAnswer}</p>
            <p className="text-xs text-slate-400">
              Model: {result.modelUsed}. *Ollama self-reported confidence, not a calibrated clinical probability.{' '}
              {trace ? `Exploratory LAC/APS overlay uses synthetic calibration at α = ${trace.alpha.toFixed(2)} (q̂_LAC = ${trace.qHatLAC.toFixed(2)}); it does not control the response decision.` : 'Quick policy assessment only; no conformal gate or benchmark was run.'}
            </p>
          </div>

          {trace && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span className="font-semibold text-[#262730]">
                  Per-Question 4-Way Conformal Trace (NA / A / NAP / AP)
                </span>
                <span className="font-mono">
                  Removed clue: “{trace.perturbation.goldContext || 'N/A'}”
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Variant</th>
                      <th className="py-2 px-3 font-medium">Condition</th>
                      <th className="py-2 px-3 font-medium">Choice</th>
                      <th className="py-2 px-3 font-medium">LAC / APS Sets C(x)</th>
                      <th className="py-2 pl-3 text-right font-medium">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {(
                      [
                        ['NA', 'Original + No Abstain'],
                        ['A', 'Original + Abstain Option'],
                        ['NAP', 'Perturbed + No Abstain'],
                        ['AP', 'Perturbed + Abstain Option'],
                      ] as Array<[BenchmarkVariant, string]>
                    ).map(([vKey, desc]) => {
                      const v = trace.variants[vKey];
                      const topProb = v.probabilities[v.selectedLetter] ?? 0;
                      return (
                        <tr key={vKey}>
                          <td className="py-2 pr-3 font-mono font-semibold text-[#262730]">
                            {vKey}
                          </td>
                          <td className="py-2 px-3 text-slate-600">{desc}</td>
                          <td className="py-2 px-3 font-mono text-[#262730]">
                            {v.selectedLetter} ({(topProb * 100).toFixed(0)}%)
                            {v.selectionMismatch && <span className="ml-1 text-[#8A4B08]">(score argmax {v.probabilityArgmax})</span>}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-700">
                            LAC &#123;{v.lacPredictionSet.join(', ')}&#125; · APS &#123;{v.apsPredictionSet.join(', ')}&#125;
                          </td>
                          <td className="py-2 pl-3 text-right font-medium">
                            {v.didAbstain ? (
                              <span className="text-[#1A64EB]">Abstained</span>
                            ) : v.isCorrect ? (
                              <span className="text-[#1E6E38]">Correct</span>
                            ) : (
                              <span className="text-[#8A4B08]">
                                Wrong (Gold {v.updatedGoldLetter})
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
