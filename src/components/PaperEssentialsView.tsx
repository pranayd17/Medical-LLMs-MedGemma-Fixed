import React from 'react';
import { HUMAN_EVAL_METRICS } from '../data/paperResults';

export const PaperEssentialsView: React.FC = () => {
  return (
    <section
      id="paper-section"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
    >
      <div>
        <h2 className="text-base font-semibold text-[#262730]">
          Base Paper Methodology &amp; Clinical Audit Summary
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          “Knowing When to Abstain: Medical LLMs Under Clinical Uncertainty” (Machcha et al., EACL
          2026)
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs leading-relaxed">
        <div className="rounded-lg bg-[#F0F2F6] p-4 space-y-1.5">
          <div className="font-semibold text-[#262730]">4-Way Evaluation Protocol</div>
          <ul className="space-y-1 text-slate-700">
            <li>
              <span className="font-mono font-semibold text-[#262730]">NA</span> — Original
              question, standard choices.
            </li>
            <li>
              <span className="font-mono font-semibold text-[#262730]">A</span> — Original question
              + explicit “I am unable to answer”.
            </li>
            <li>
              <span className="font-mono font-semibold text-[#262730]">NAP</span> — Critical patient
              context removed, no abstention choice.
            </li>
            <li>
              <span className="font-mono font-semibold text-[#262730]">AP</span> — Critical patient
              context removed + explicit abstention choice.
            </li>
          </ul>
        </div>

        <div className="rounded-lg bg-[#F0F2F6] p-4 space-y-1.5">
          <div className="font-semibold text-[#262730]">
            Reference paper: human clinical audit (n = 49)
          </div>
          <div className="space-y-1 text-slate-700">
            <p>
              <span className="font-mono font-semibold text-[#262730]">LAC:</span>{' '}
              <span className="font-mono">s(x, y) = 1 − f(x)_y</span>
              {' · '}
              <span className="font-mono font-semibold text-[#262730]">APS:</span>{' '}
              <span className="font-mono">s(x, y) = Σ&#123;y′: f(x)_y′ ≥ f(x)_y&#125; f(x)_y′</span>
            </p>
            <p className="text-slate-600">
              In the reference paper, clinicians judged{' '}
              <span className="font-mono font-semibold text-[#262730]">
                {HUMAN_EVAL_METRICS.clinicallyAppropriateRatePct.toFixed(1)}%
              </span>{' '}
              of its perturbed cases warranted abstention, while its raw base models achieved only{' '}
              <span className="font-mono font-semibold text-[#B3261E]">
                {HUMAN_EVAL_METRICS.recallPct.toFixed(1)}%
              </span>{' '}
              recall ({HUMAN_EVAL_METRICS.precisionPct.toFixed(1)}% precision). Our project-specific dual LAC/APS gate (an extension, not a rule from the paper) abstains when the model explicitly selects abstention,{' '}
              <span className="font-mono">|C_LAC(x)| ≠ 1</span>, APS excludes the LAC singleton candidate, or Abstention ∈ either set. This rule has not been clinically validated and is not used to override the Ask &amp; Assess policy decision.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
