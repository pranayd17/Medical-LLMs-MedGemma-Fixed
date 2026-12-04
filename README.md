# Medical LLMs That Know When To Refuse — MedGemma 4B / Ollama edition

This is the supplied React/Vite + Express/TypeScript application configured to use MedGemma 4B through local Ollama inference. All four bundled dataset JSON archives, paper reference assets, UI sections, perturbation workflow, NA/A/NAP/AP variants, LAC/APS functions and conformal gate are retained.

## Windows quick start

1. Install Node.js 22 LTS (22.12 or newer) from https://nodejs.org/en/download and Ollama from https://ollama.com/download/windows. Open Ollama and let it run in the background. If not running, open a separate terminal and run `ollama serve` (leave it open; if the port is already in use, Ollama is probably already running).
2. Extract the ZIP completely. Open PowerShell or Command Prompt inside the extracted project folder (the folder containing `package.json`).
3. Run these commands, one by one:

   ```powershell
   ollama pull medgemma:4b
   npm install
   npm run dev
   ```

   Alternatively, double-click `setup_windows.bat` once, then `start_windows.bat` each time. The setup script installs dependencies and downloads the default model only if not already installed. Initial installation requires internet access. If PowerShell blocks npm.ps1, use Command Prompt or replace `npm` with `npm.cmd`.
4. Open http://localhost:3000. The header shows the model and whether it is ready. Use Ask & Assess for a single question; use Evaluation Metrics & Datasets to select one dataset and run a 30-, 50-, or 100-case live pilot for local inference. The CPU can be slow because a question requires several separate model calls; keep the terminal and browser open.

## Select a different local model

Default: `medgemma:4b`, a medical-domain model (approximately 3.3 GB download; https://ollama.com/library/medgemma:4b). Actual RAM usage is higher. If already installed, skip the pull command. This application uses text-only medical QA, not image inputs. MedGemma is intended for research/development and is not clinically validated by this application.

```powershell
ollama pull medgemma:4b
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Keep `OLLAMA_MODEL=medgemma:4b` for the requested model, or set another installed tag, save, then restart the Node server. If migrating an existing folder, update its existing .env (and any OLLAMA_MODEL environment override) to medgemma:4b. If using CMD instead of PowerShell, use `copy .env.example .env`. To use another model already installed, check `ollama list` and set the exact tag. Use a local model, not a cloud model, if offline operation is required.

Configuration (all optional; defaults work without .env):

| Name | Default | Purpose |
|---|---|---|
| OLLAMA_BASE_URL | http://127.0.0.1:11434 | Local Ollama API |
| OLLAMA_MODEL | medgemma:4b | Model tag |
| OLLAMA_TIMEOUT_MS | 900000 | Timeout per inference request |
| OLLAMA_NUM_CTX | 4096 | Context window; increase if long prompts are truncated, with increased memory use |
| PORT | 3000 | Web application port |

## What changed

- `ollama.ts`: native `/api/chat` JSON-schema requests, local model discovery via `/api/tags`, timeout and readable error messages, structured output validation and one retry for malformed output. No Gemini SDK or API key. No invented fallback predictions on errors.
- `server.ts`: all three inference endpoints use Ollama. Separate variant calls use actual relettered answer choices and do not receive the gold label. The ask route prepares a clinical policy and question first, then makes four independent evaluations. Sequential execution avoids unnecessary parallel model memory demands. The server binds to loopback for local access.
- `src/App.tsx` / `ComparisonView.tsx`: local model connection status; dataset-specific stratified 30/70 calibration/test splits; live pilots recalibrate from the selected Ollama model's own scores; raw abstention and the project-specific conformal-gate rate are reported separately. Generated custom gold labels are excluded from benchmark aggregates. The original reference CSV export remains a paper-metrics export.
- `package.json`: removed Google SDK, adjusted dependency versions to a Node 22-compatible toolchain, fixed the start script to run TypeScript through tsx. Removed external font downloads; local font fallbacks remain.

## Evaluation methodology and limitations (read before reporting results)

### Offline dashboard

The full-dataset dashboard is a **deterministic synthetic simulation**, not a MedGemma benchmark run. `src/utils/datasetEvaluator.ts` creates hand-set, seeded probability distributions using demonstration priors. These values are useful for checking the UI, plotting LAC/APS sets, and explaining the workflow; they are **not measured model accuracy, confidence, abstention, or coverage**. Do not report offline percentages as MedGemma results.

The combined offline score excludes the 7 illustrative AMBOSS cases and any records whose perturbed stem is unchanged. The four MedQA no-op perturbations are excluded from paired NA/AP analysis. The current source files contain 5,514 records; the eligible non-AMBOSS perturbation set contains 5,503 records.

### Live Ollama pilot

In Evaluation Metrics & Datasets, select one dataset (MedQAbstain, MedQA, MedMCQA, or PubMedQA) and run a 30-, 50-, or 100-case pilot. The application performs four sequential Ollama calls per question (NA, A, NAP, AP), uses 30% of the live sample for LAC/APS calibration, and evaluates the remaining 70%. Calibration is performed separately for the selected dataset. The 30-case option is only a minimum exploratory pilot; 100 or more cases is preferable. The 7 local AMBOSS examples are illustrative and are not eligible for live conformal calibration.

Ollama/MedGemma in this application returns **self-reported option scores in JSON**, not token logits or API log-probabilities. These scores are normalized and used as nonconformity scores for an approximate model-specific conformal evaluation. Accuracy and raw abstention use the model's explicit selected option; the app flags when that option disagrees with the score-distribution argmax. This differs from the reference paper's logit/log-probability-based protocol and is not an exact reproduction. The split-conformal interpretation depends on exchangeability and a consistent scoring procedure; it does not establish clinical safety or replace external validation.

### How this project relates to the paper

- The paper evaluates MedQA (1,007 test examples) and AMBOSS (1,000 test examples). This project includes the 1,007-case MedQA file but only 7 illustrative AMBOSS vignettes; therefore, an AMBOSS result from this app is not comparable to the paper's 1,000-case result.
- The 1,500-record `MedQAbstain` file is an additional project dataset. It is **not** the same thing as the MedAbstain benchmark/framework introduced in the reference paper.
- MedMCQA is an additional project stress test with project-defined masking/qualifier perturbations. PubMedQA uses abstract-withheld perturbations. These are not the paper's exact GPT-4.1-mini single-critical-clue removal protocol.
- Four MedQA records have identical original and perturbed stems; they are excluded from paired NA/AP analysis.
- The paper's human-evaluation statistics (49 labelled perturbed/AP instances; 77.55% clinician-appropriate abstention; 71.43% precision; 13.16% recall) are **paper results**, not measurements of this project's MedGemma model.

### Abstention gate

The dual LAC/APS conformal gate is a **project-specific extension**, not a gate defined by the paper. It abstains if the model explicitly abstains, the abstention option appears in either set, the LAC set is empty/non-singleton, or APS excludes the sole LAC candidate. APS is used as a consistency check, not as a second singleton requirement. The gate-abstention rate must not be called “safe abstention” unless it is evaluated against independent clinician annotations. The Ask & Assess policy decision is not overridden by the synthetic-threshold trace; the trace is exploratory only.

This is a research prototype, not a diagnostic or treatment system. No patient-identifiable data should be entered.

## Storage on Windows

MedGemma 4B requires about 3.3 GB for the model alone; allow extra free space for temporary files and Node dependencies. If C: is full, quit Ollama from the system tray, set `OLLAMA_MODELS` to an existing folder on a drive with sufficient space (for example `setx OLLAMA_MODELS "E:\OllamaModels"` in CMD), then restart Ollama. Existing models are not automatically moved; copy them if needed before removing the old files.

## Troubleshooting

- **Cannot connect:** open Ollama or run `ollama serve`. Check http://localhost:11434/api/tags.
- **Model not found:** `ollama list` then `ollama pull medgemma:4b` or the selected tag.
- **Invalid JSON or missing probabilities:** retry or choose a larger model. Invalid model outputs are reported as errors rather than fabricated.
- **Out of memory / slow CPU:** close other applications or reduce OLLAMA_NUM_CTX if appropriate; switching to a smaller model changes the experiment.
- **Port 3000 in use:** change `PORT=3001` in `.env` and use http://localhost:3001.
- **Check application backend:** http://localhost:3000/api/health.
- **Tests/build:** `npm test`, `npm run lint`, `npm run build`. The `ollama.test.ts` test mocks Ollama HTTP; it is not evidence of real model performance.

Packaging verification: the Ollama transport mock test was executed locally. Installing dependencies and running real Ollama were unavailable in the packaging environment (npm registry DNS access and Ollama runtime unavailable). Run the commands above on your machine to verify live execution.

## Fast assessment

The Ask & Assess form defaults to one short structured MedGemma request (384 output tokens, one attempt, 240-second configurable timeout). It reports subjective model confidence and does not run LAC/APS. The optional four-way research trace makes four additional variant evaluations and displays an exploratory overlay using synthetic thresholds; that overlay does not control the Ask & Assess response decision. For benchmark metrics, use the live dataset pilot, which calibrates on the selected model's own 30% sample rather than borrowing synthetic thresholds. Stop any previous application instance before starting this version. No model download is needed if `ollama list` already shows `medgemma:4b`.
