# TrustChain AI: Sentinel

Local CPU-first self-auditing AI decision engine for SNH-AI-05 enterprise IT incident management.

```text
Incident evidence → paired NLI → hybrid contradiction verifier → policy gates
       ↓                  ↓                 ↓                     ↓
 provenance graph   confidence/uncertainty   conflicts       APPROVE/REJECT/ESCALATE
       └──────────── SQLite + SHA-256 audit + human feedback ────────────┘
```

## Product capabilities

- Genuine local Transformers.js MNLI inference with paired tokenizer and q8 ONNX CPU execution.
- Explicit fallback mode when the model/cache is unavailable; fallback is never presented as model output.
- Evidence graph with provenance, supporting/conflicting/possible/unrelated relations, missing evidence, and policy nodes.
- Hybrid contradiction verification across relevance, entity/scope, time, numeric, status, negation, and NLI signals.
- Transparent confidence/uncertainty factors, human review, counterfactual evidence removal/replacement, and decision replay.
- Persistent SQLite traces, reliability cohorts, outcome feedback, audit checkpoints, and duplicate-outcome protection.
- Premium responsive dashboard with model diagnostics, audit explorer, graph, review controls, and synthetic demonstrations A/B/C.

## Run locally

```powershell
npm.cmd install
npm.cmd run check
npm.cmd test
npm.cmd run build
npm.cmd run build:web
npm.cmd run dev
# second terminal
npm.cmd run dev:web
```

API: `http://127.0.0.1:8787` · dashboard: `http://localhost:5173/` (or the next available Vite port).

Set `$env:SENTINEL_DISABLE_MODEL='1'` only to explicitly exercise deterministic fallback. The model cache is selected from `SENTINEL_MODEL_CACHE`, `%LOCALAPPDATA%\\TrustChain-AI\\models`, or the complete Transformers.js package cache. See [`MODEL_DOCUMENTATION.md`](./MODEL_DOCUMENTATION.md).

## Demonstration scenarios

- **Demo A:** Cache warm-up · safe verified action → APPROVE.
- **Demo B:** Search indexing delay · conflicting reports → ESCALATE.
- **Demo C:** Unauthorized production change · policy reject → REJECT.

Follow [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md) for the repeatable five-minute narration.

Release evidence includes the actual [command-center screenshot](./submission-assets/screenshots/scenario-a-command-center.png), [diagnostics screenshot](./submission-assets/screenshots/scenario-a-diagnostics.png), [architecture diagram](./submission-assets/diagrams/architecture.svg), and [AI verification pipeline](./submission-assets/diagrams/ai-verification-pipeline.svg).

## Measurement

The fresh Phase 5 model-backed benchmark contains 12 calibration and 48 held-out cases, balanced 16/16/16. Held-out macro F1 was `1.000`; contradiction precision/recall/F1 were `0.500/1.000/0.667`; safe approval coverage was `100%`; unsafe approval rate was `0%`; model latency p50/p95 was `19.835/43.566 ms`; end-to-end latency p50/p95 was `77.437/130.827 ms`; RSS was `258.621 MiB`. These are synthetic-template measurements, not production generalization claims.

Artifacts: [`benchmark-phase5-model-backed.json`](./artifacts/benchmark-phase5-model-backed.json), [`benchmark-phase5-fallback.json`](./artifacts/benchmark-phase5-fallback.json), and the preserved Phase 4 artifacts.

## AI methodology and disclosures

Model: `Xenova/distilbert-base-uncased-mnli@main`, Transformers.js, ONNX Runtime CPU, q8 weights; labels are verified from the model configuration. No training or fine-tuning is performed. Generated output tokens are not applicable because this is encoder-only classification; input tokens are measured by the tokenizer. GPU/VRAM and vector database are not used. Confidence is heuristic rather than calibrated probability. All incidents and benchmark data are original synthetic examples.

Material dependencies: React, Fastify, Zod, `node:sqlite`, Transformers.js, ONNX Runtime. AI assistance was used during development and is disclosed for participant review. No secrets, credentials, private incident data, or participant identifiers belong in source control.

## Official submission alignment

The submission deck/report materials follow the official five-section sequence and AI checklist. See [`FINAL_PROJECT_REPORT.md`](./FINAL_PROJECT_REPORT.md), [`docs/PRESENTATION.md`](./docs/PRESENTATION.md), [`docs/AI_METRICS.md`](./docs/AI_METRICS.md), and [`docs/SUBMISSION_CHECKLIST.md`](./docs/SUBMISSION_CHECKLIST.md). Publishing, uploading, sharing, and submission remain intentionally unperformed.
