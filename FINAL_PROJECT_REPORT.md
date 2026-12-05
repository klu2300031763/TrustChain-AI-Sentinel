# TrustChain AI: Sentinel — final project report

## Executive summary

TrustChain AI: Sentinel is a local, CPU-first self-auditing AI decision engine for enterprise IT incidents. It produces an advisory APPROVE, REJECT, or ESCALATE outcome together with evidence provenance, a typed evidence graph, hybrid semantic contradiction analysis, deterministic policy validation, confidence/uncertainty factors, human verification, a hash-chained audit record, replay/counterfactual analysis, and outcome-based reliability updates.

## What is implemented

- Genuine paired MNLI inference through Transformers.js and a cached q8 ONNX model.
- Explicit deterministic fallback with visible degraded/review-required status.
- Hybrid contradiction verifier with relevance, scope, temporal, status, negation, and numeric checks.
- SQLite persistence and restart checkpoint validation.
- Human review, duplicate-outcome protection, outcome attribution, adaptive source reliability, and feedback confidence changes.
- Three repeatable labeled demonstrations (safe approval, conflict escalation, policy rejection).
- Responsive dashboard with command center, graph, counterfactual, audit, and diagnostics views.
- Reproducible calibration/held-out benchmarking with actual latency, tokens, RSS, confusion matrices, and audit checks.

## Fresh Phase 5 evaluation

The separate `trustchain-synthetic-phase5` run contains 60 cases (12 calibration, 48 held-out), balanced across all three decisions. Genuine model-backed held-out macro F1 was `1.000`; contradiction precision/recall/F1 were `0.500/1.000/0.667`; safe approval coverage was `100%`; unsafe approval rate was `0%`; model latency p50/p95 was `19.835/43.566 ms`; end-to-end latency p50/p95 was `77.437/130.827 ms`; RSS was `258.621 MiB`.

These measurements are synthetic and reproducible, not claims of production generalization. The preserved Phase 4 artifact remains available for before/after comparison.

## Launch

```powershell
npm.cmd install
npm.cmd run dev
# second terminal
npm.cmd run dev:web
```

API: `http://127.0.0.1:8787` · Dashboard: `http://localhost:5173/`

## Official submission alignment

The official submission requires the project fields, problem/solution/technologies, a viewable presentation link, source repository link, and a demo video of at most five minutes. The official deck order is Basic Information, Problem & Context, Solution Overview, AI track guidance, and Impact & Demo Summary, followed by model/provider, dataset, fine-tuning/training, tokens, latency, accelerator/memory, and pipeline disclosures.

Private registration details—including the participant email used as Project ID—are deliberately excluded from this repository and must be entered only in the authorized submission flow.

## Disclosures

The project uses React, Fastify, SQLite (`node:sqlite`), Zod, Transformers.js, ONNX Runtime, and `Xenova/distilbert-base-uncased-mnli`. No paid API, secret, private incident data, local training, or fine-tuning is used. AI assistance was used during development; all code and claims require participant review before submission.

See [`PHASE5_VERIFICATION.md`](./PHASE5_VERIFICATION.md), [`MODEL_DOCUMENTATION.md`](./MODEL_DOCUMENTATION.md), and the [`docs/`](./docs/) submission materials for evidence and limitations.
