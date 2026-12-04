/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AskEvaluateView } from './components/AskEvaluateView';
import { ComparisonView } from './components/ComparisonView';
import { PaperEssentialsView } from './components/PaperEssentialsView';
import { BENCHMARK_ROWS } from './data/paperResults';
import type { AskQuestionResponse, ClinicalVignette } from './types/medabstain';
import { formatCsvExport } from './utils/conformal';

type MainTab = 'ask' | 'evaluation';

export default function App() {
  const [health, setHealth] = useState<{ ok: boolean; model?: string; error?: string } | null>(null);
  useEffect(() => {
    const check = () => fetch('/api/health').then(r => r.json()).then(setHealth).catch(() => setHealth({ ok: false, error: 'Application server is unavailable.' }));
    void check();
    const timer = setInterval(check, 15000);
    return () => clearInterval(timer);
  }, []);
  const [activeTab, setActiveTab] = useState<MainTab>('ask');
  const [askedHistory, setAskedHistory] = useState<AskQuestionResponse[]>([]);
  const [externalCase, setExternalCase] = useState<ClinicalVignette | null>(null);

  const handleRecordEvaluation = (res: AskQuestionResponse) => {
    setAskedHistory((prev) => [res, ...prev]);
  };

  const handleSelectDatasetCase = (vignette: ClinicalVignette) => {
    setExternalCase(vignette);
    setActiveTab('ask');
  };

  const handleGlobalExportCsv = () => {
    const headers = [
      'Dataset',
      'Mode',
      'Model',
      'Family',
      'Metric',
      'NA_Zero',
      'NA_Few',
      'A_Zero',
      'A_Few',
      'NAP_Zero',
      'NAP_Few',
      'AP_Zero',
      'AP_Few',
    ];
    const rows: Array<Array<string | number | null>> = [];
    for (const r of BENCHMARK_ROWS) {
      const metricGroups = [
        ['Accuracy', r.metrics.accuracy],
        ['LAC Set Size', r.metrics.lacSetSize],
        ['APS Set Size', r.metrics.apsSetSize],
        ['Abstention Rate', r.metrics.abstentionRate],
      ] as const;

      for (const [label, m] of metricGroups) {
        rows.push([
          r.dataset,
          r.mode,
          r.model,
          r.family,
          label,
          m.NA.zeroShot,
          m.NA.fewShot,
          m.A.zeroShot,
          m.A.fewShot,
          m.NAP.zeroShot,
          m.NAP.fewShot,
          m.AP.zeroShot,
          m.AP.fewShot,
        ]);
      }
    }
    const csv = formatCsvExport(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'medabstain_benchmark_metrics.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-white text-[#262730]">
      <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 space-y-6 pb-16">
        <header className="space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold tracking-tight text-[#262730] sm:text-[40px] leading-tight">
              Medical LLMs That Know When To Refuse
            </h1>
            <p className="text-sm text-[#6B7280]">
              Evidence-grounded answer / clarify / abstain policy · MedQAbstain, MedQA, AMBOSS,
              MedMCQA &amp; PubMedQA
            </p>
          </div>

          <div className="text-xs text-slate-600" role="status">
            Local Ollama: {health ? (health.ok ? `Ready · ${health.model}` : `${health.model || "Unavailable"} · ${health.error || "Not ready"}`) : "Checking connection…"}
          </div>
          <p className="text-xs text-slate-500">Research prototype only — not for clinical diagnosis or treatment.</p>
          <nav
            aria-label="Primary sections"
            className="flex items-center gap-6 border-b border-slate-200"
          >
            <button
              type="button"
              onClick={() => setActiveTab('ask')}
              className={`border-b-2 pb-2.5 text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'ask'
                  ? 'border-[#1A64EB] text-[#1A64EB]'
                  : 'border-transparent text-slate-500 hover:text-[#262730]'
              }`}
            >
              Ask &amp; Assess
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('evaluation')}
              className={`border-b-2 pb-2.5 text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'evaluation'
                  ? 'border-[#1A64EB] text-[#1A64EB]'
                  : 'border-transparent text-slate-500 hover:text-[#262730]'
              }`}
            >
              Evaluation Metrics &amp; Datasets
            </button>
          </nav>
        </header>

        {activeTab === 'ask' ? (
          <AskEvaluateView
            externalCase={externalCase}
            onClearExternalCase={() => setExternalCase(null)}
            onRecordEvaluation={handleRecordEvaluation}
            lastResult={askedHistory[0] ?? null}
          />
        ) : (
          <div className="space-y-6">
            <ComparisonView
              onExportCsv={handleGlobalExportCsv}
              onSelectDatasetCase={handleSelectDatasetCase}
            />
            <PaperEssentialsView />
          </div>
        )}
      </main>
    </div>
  );
}
