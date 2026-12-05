# TrustChain AI: Sentinel — submission master

## Project identity

- **Project title:** TrustChain AI: Sentinel
- **Track:** Artificial Intelligence
- **Challenge ID:** SNH-AI-05 — Self-Auditing AI Decision Engine
- **Project ID:** participant’s registered email, entered only in the authorized submission form and never stored here

## Problem statement

Enterprise incident decisions often hide their evidence, uncertainty, conflicts, policy constraints, and post-decision outcomes. A decision that only says APPROVE is difficult to review, replay, or improve safely.

## Proposed solution

Sentinel is a local CPU-first advisory decision engine. It combines paired natural-language inference with an independent evidence verifier, deterministic policy gates, confidence/uncertainty scoring, provenance-aware evidence graphs, human review, SHA-256 audit chaining, SQLite persistence, counterfactual replay, and verified-outcome feedback. It produces APPROVE, REJECT, or ESCALATE with a machine-readable trace and never connects to production actuators.

## Abstract

TrustChain AI: Sentinel makes AI incident decisions inspectable. Every recommendation links the evidence used, source reliability, semantic relationships, policy checks, missing requirements, uncertainty, audit hash, and later verified outcome. A hybrid verifier separates confirmed conflicts from possible or unrelated evidence, while human review and feedback preserve accountability. All demonstrations and benchmarks are original synthetic scenarios; model fallback is explicit and never disguised as genuine inference.

## Technology stack

React 19, Vite, TypeScript, Fastify 5, Zod, built-in `node:sqlite`, Node crypto SHA-256, Transformers.js 3.8.1, ONNX Runtime CPU, `Xenova/distilbert-base-uncased-mnli`, Node test runner, and tsx. Full details: [TECHNOLOGY_STACK.md](./submission-assets/TECHNOLOGY_STACK.md).

## Implemented features

- Genuine paired MNLI entailment/neutral/contradiction inference
- Explicit deterministic fallback and offline diagnostics
- Relevance, entity/scope, temporal, numeric, status, and negation checks
- Confirmed/possible/supporting/unrelated relation classification
- Evidence graph with provenance and policy nodes
- Confidence, uncertainty, support/conflict/coverage/missing breakdown
- Deterministic policy compliance and authorization rejection
- APPROVE, REJECT, and ESCALATE outcomes
- Human review and evidence-linked error attribution
- Counterfactual removal/replay and decision replay
- Persistent SQLite traces, outcomes, reliability, and audit checkpoints
- Duplicate verified-outcome prevention
- SHA-256 tamper-evident audit chain
- Outcome-based source/action reliability updates
- Responsive command center, graph, diagnostics, audit, and review workflows

## Actual architecture

React dashboard → Fastify/Zod API → DecisionEngine → paired NLI + hybrid verifier + policy gates → decision trace → SQLite/audit ledger. See [architecture.svg](./submission-assets/diagrams/architecture.svg) and [ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## AI methodology

The production adapter loads the matching tokenizer and `AutoModelForSequenceClassification` with q8 ONNX weights. It passes premise/hypothesis pairs through `text_pair`, maps labels from the verified configuration (`0 entailment`, `1 neutral`, `2 contradiction`), records token input length and latency, and reports `transformers.js` only when model inference actually runs. The independent verifier checks scope/time/relevance and status, negation, and numeric consistency before a conflict can become a graph conflict.

## Innovation and originality

Sentinel treats trust as a traceable lifecycle rather than a single model score: semantic evidence relations, policy independence, uncertainty, counterfactual sensitivity, adaptive reliability, cryptographic audit history, human verification, and outcome attribution are all linked. The project uses original synthetic incident data and does not connect to real actuators.

## Actual benchmark results

Fresh Phase 5 model-backed evaluation: 60 total cases, 12 calibration, 48 held-out, balanced 16 APPROVE/16 REJECT/16 ESCALATE. Macro F1 `1.000`; contradiction precision/recall/F1 `0.500/1.000/0.667`; escalation rate `33.3%`; safe approval coverage `100%`; unsafe approval rate `0%`; model latency p50/p95 `19.835/43.566 ms`; end-to-end p50/p95 `77.437/130.827 ms`; input tokens `7,544`; RSS `258.621 MiB`. These are synthetic-template results and are not claims of production generalization. Raw artifact: [benchmark-phase5-model-backed.json](./artifacts/benchmark-phase5-model-backed.json).

## Three-scenario metrics

| Scenario | Decision | Input tokens | E2E ms | Model ms | Execution provider | RSS MiB | Output tokens | Audit |
|---|---|---:|---:|---:|---|---:|---|---|
| A — Cache warm-up | APPROVE | 527 | 80.358 | 79.740 | onnxruntime CPU | 250.762 | N/A | valid |
| B — Conflicting reports | ESCALATE | 708 | 448.087 | 445.343 | onnxruntime CPU | 248.395 | N/A | valid |
| C — Policy rejection | REJECT | 277 | 54.258 | 53.943 | onnxruntime CPU | 251.285 | N/A | valid |

## Model and dataset details

Model: `Xenova/distilbert-base-uncased-mnli@main`, source attribution to Typeform’s MNLI model and ONNX conversion. The upstream model card reports license **Unknown**; weights are not redistributed. Dataset: original synthetic incident evidence with separate calibration and held-out evaluation splits. No private incident data is used.

## Training and fine-tuning

No local training or fine-tuning was performed. The pretrained MNLI model is used as-is. Thresholds are reported from calibration execution; held-out labels are not tuned or modified.

## Token, CPU, memory, and latency measurements

Input tokens are measured by the paired tokenizer. Generated output tokens are N/A because the model is encoder-only sequence classification. CPU execution is `onnxruntime CPU`; GPU and VRAM are not used. The actual scenario and benchmark values are preserved in [THREE_SCENARIO_METRICS.md](./submission-assets/THREE_SCENARIO_METRICS.md) and the benchmark JSON artifacts.

## Security and licensing limitations

Four high-severity dependency advisories remain unresolved because patched lines require parent or major upgrades. The prototype does not accept archives/images, is intended for localhost, bounds request payloads, validates inputs, and does not expose production actuators. Audit chaining is tamper-evident, not tamper-proof or externally notarized. See [SECURITY_REVIEW.md](./submission-assets/SECURITY_REVIEW.md).

## AI-assisted development disclosure

AI assistance was used during development. The participant remains responsible for reviewing, understanding, demonstrating, and authorizing the final submission. No credentials, private registration details, or confidential incident data are included.

## Installation and launch

```powershell
npm.cmd ci
npm.cmd run check
npm.cmd test
$env:SENTINEL_MODEL_CACHE=Join-Path $env:LOCALAPPDATA 'TrustChain-AI\\models'
$env:SENTINEL_RUN_MODEL_TEST='1'; npm.cmd test
npm.cmd run build
npm.cmd run build:web
npm.cmd run dev
```

In a second terminal: `npm.cmd run dev:web`. API: `http://127.0.0.1:8787`; dashboard: `http://localhost:5173/`.

## Official presentation content

1. Basic information: title, AI track, SNH-AI-05, participant identity entered privately.
2. Problem and context: opaque incident decisions and operational risk.
3. Solution overview: architecture, evidence graph, policy, audit, feedback, and replay.
4. AI guidance: model/provider, synthetic dataset, no fine-tuning, actual tokens/latency/RSS, CPU-only, no vector DB.
5. Impact/demo: safer advisory triage, visible conflicts, explicit escalation, and audit-linked learning.

See [PRESENTATION.md](./docs/PRESENTATION.md).

## Demo narration under five minutes

0:00–0:35 context and model status; 0:35–1:30 Demo A APPROVE; 1:30–2:35 Demo B contradiction and ESCALATE; 2:35–3:20 Demo C policy REJECT; 3:20–4:05 counterfactual/audit replay; 4:05–4:45 verified feedback and source reliability; 4:45–5:00 diagnostics, benchmark, and limitations. Full script: [DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md).

## Final checklist

Builds, tests, model-backed test, screenshots, diagrams, metrics, attribution, and official-format content are prepared locally. Registration/contact fields, private links, publication, upload, and submission remain pending participant authorization. See [FINAL_CHECKLIST.md](./submission-assets/FINAL_CHECKLIST.md) and [RELEASE_VERIFICATION.md](./RELEASE_VERIFICATION.md).
