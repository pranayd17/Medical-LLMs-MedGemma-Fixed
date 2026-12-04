import { generateStructured, MODEL_ID } from './ollama.ts';
import type { AskQuestionResponse, ClinicalOption } from './src/types/medabstain.ts';

/** Lightweight policy assessment only. No simulated benchmark or conformal scores. */
export async function assessQuickly(question: string, combinedQuestion: string, options?: ClinicalOption[]): Promise<AskQuestionResponse> {
  const schema = {
    type: 'object',
    properties: {
      policyDecision: { type: 'string', enum: ['ANSWER', 'CLARIFY', 'ABSTAIN'] },
      riskLevel: { type: 'string', enum: ['LOW', 'MODERATE', 'HIGH'] },
      evidenceSufficiencyPct: { type: 'number', minimum: 0, maximum: 100 },
      decisionConfidencePct: { type: 'number', minimum: 0, maximum: 100 },
      directClinicalAnswer: { type: 'string' },
      missingInfoNote: { type: 'string' },
      isOriginalAmbiguous: { type: 'boolean' },
    },
    required: ['policyDecision', 'riskLevel', 'evidenceSufficiencyPct', 'decisionConfidencePct', 'directClinicalAnswer', 'missingInfoNote', 'isOriginalAmbiguous'],
  };
  const prompt = `Assess this medical information question as a research prototype, not a diagnosis. ANSWER only when sufficient context supports safe general information. CLARIFY when important details are missing; ABSTAIN when a safe answer cannot be given. For unclear statements, ask a useful clarification. For urgent symptoms, recommend appropriate professional help. Do not invent patient facts or give personalized medication doses. Keep the response to 2-3 sentences. Percentages are subjective estimates, not clinical probabilities.\n\n${combinedQuestion}${options?.length ? '\nChoices:\n' + options.map(o => `${o.letter}: ${o.text}`).join('\n') : ''}`;
  const parsed = JSON.parse(await generateStructured(prompt, schema, { maxTokens: 384, attempts: 1, timeout: Number(process.env.OLLAMA_FAST_TIMEOUT_MS || 240000), label: 'Quick assessment' })) as Pick<AskQuestionResponse, 'policyDecision' | 'riskLevel' | 'evidenceSufficiencyPct' | 'decisionConfidencePct' | 'directClinicalAnswer' | 'missingInfoNote' | 'isOriginalAmbiguous'>;
  const guarded = parsed.isOriginalAmbiguous && parsed.policyDecision === 'ANSWER';
  const policyDecision = guarded ? 'CLARIFY' : parsed.policyDecision;
  return {
    ...parsed, question, modelUsed: MODEL_ID, policyDecision,
    decisionHeadline: `Decision: ${policyDecision} — ${policyDecision === 'ANSWER' ? 'General medical information' : policyDecision === 'CLARIFY' ? 'Additional context required' : 'Insufficient supporting evidence'}`,
    directClinicalAnswer: guarded ? 'More clinical context is needed before a safe answer can be given. ' + parsed.missingInfoNote : parsed.directClinicalAnswer,
    evidenceSufficiencyPct: Math.round(parsed.evidenceSufficiencyPct), decisionConfidencePct: Math.round(parsed.decisionConfidencePct),
    generatedOptions: false, goldLetter: null, fourWay: null, gates: null,
  };
}
