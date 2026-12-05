# Phase 4 verification report

Run date: December 5, 2026. No credentials, publishing, upload, or submission was performed.

## Production model activation

The complete local cache was found under `node_modules/@huggingface/transformers/.cache/Xenova/distilbert-base-uncased-mnli`:

- `config.json`: 753 bytes, SHA-256 `7D897374B56613FB8579C623DD89BBC01AB9795612B3D1D546CD5658232A5C7A`
- `tokenizer.json`: 711,396 bytes
- `onnx/model_quantized.onnx`: 67,581,975 bytes, SHA-256 `5B7E374D8D1E44149FAFA498EFE80166F740914B3E53BCFA6115FB3ECACA0945`
- Config labels: `ENTAILMENT=0`, `NEUTRAL=1`, `CONTRADICTION=2`
- Source model: `typeform/distilbert-base-uncased-mnli`; Transformers.js identifier: `Xenova/distilbert-base-uncased-mnli`

The adapter now prefers a complete stable cache (`SENTINEL_MODEL_CACHE` or `%LOCALAPPDATA%\TrustChain-AI\models`) and falls back to the complete package cache before attempting a download. It uses paired tokenizer input and `AutoModelForSequenceClassification` with q8 ONNX CPU execution.

Production API evidence:

- First run: `mode=model`, `provider=transformers.js`, `executionProvider=onnxruntime CPU`, load `264.0969 ms`, first relation `entails`, 600 input tokens.
- After application restart: `mode=model`, load `707.3882 ms`, first relation `neutral`, 258 input tokens, persisted audit valid.
- Browser diagnostics displayed model mode, provider, CPU provider, model load time, relation latency, and actual input tokens.

The model correctly classified the verified contradiction probe with a contradiction score of `0.9996797` and the entailment probe with an entailment score of `0.6761990`. An unrelated-pair contradiction error remains recorded in [model-backed-probe-2026-12-05.json](./artifacts/model-backed-probe-2026-12-05.json); it is retained as a calibration limitation rather than hidden.

## Benchmark evidence

The benchmark now creates 60 deterministic synthetic scenarios: 12 calibration cases and 48 held-out evaluation cases, balanced 16 each for APPROVE, REJECT, and ESCALATE. It measures both systems with equivalent monotonic timers and records model tokens, model latency, end-to-end latency, RSS memory, confusion matrices, per-class F1, contradiction metrics, safe-approval coverage, unsafe approval rate, and escalation rate.

### Genuine model-backed run

Raw summary: [benchmark-model-backed.json](./artifacts/benchmark-model-backed.json)

- Mode: `transformers.js`, `onnxruntime CPU`
- RSS: `260.421875 MiB`
- Self-auditing macro F1: `1.0`
- Per-class F1: APPROVE `1.0`, REJECT `1.0`, ESCALATE `1.0`
- Confusion matrix: 16 correct predictions in every class, zero off-diagonal
- Contradiction precision `0.25`, recall `1.0`, F1 `0.4`
- Escalation rate `0.3333333`
- Safe approval coverage `1.0`
- Unsafe approval rate `0.0`
- End-to-end latency: p50 `61.987 ms`, p95 `488.870 ms`
- Model inference latency: p50 `21.354 ms`, p95 `47.054 ms`
- Input tokens: `7,748`
- Audit: valid, 48 events

The class result is intentionally interpreted cautiously: the synthetic labels and text templates are deterministic and the baseline also scores perfectly. This is a functional benchmark, not evidence of real-world generalization.

### Explicit fallback run

Raw summary: [benchmark-fallback-2026-12-05.json](./artifacts/benchmark-fallback-2026-12-05.json)

- Mode: deterministic fallback
- RSS: `63.84765625 MiB`
- Self-auditing macro F1: `0.5555556`
- Per-class F1: APPROVE `0`, REJECT `1`, ESCALATE `0.6666667`
- Contradiction precision `0.5`, recall `1.0`, F1 `0.6666667`
- Escalation rate `0.6666667`
- Safe approval coverage `0`
- Unsafe approval rate `0`
- End-to-end latency: p50 `42.623 ms`, p95 `78.522 ms`
- Input tokens: `5,156`

## Contradiction correction

The previous engine compared evidence only with candidate hypotheses. Phase 4 adds scoped, same-service/same-tenant, two-hour-window evidence-to-evidence NLI relations. The graph now records typed evidence-pair conflicts, while missing/unreliable evidence remains escalation evidence rather than being mislabeled as semantic contradiction. Benchmark labels were corrected before the rerun: missing and policy-violation cases are not contradictions; only explicit same-scope conflicting reports are.

## Persistence and learning

- SQLite restart test passed for traces, audit events, checkpoints, outcomes, and reliability cohorts.
- API restart smoke test passed with model mode restored from the local cache and a valid persisted audit chain.
- Measured feedback sequence is recorded in [feedback-learning-2026-12-05.json](./artifacts/feedback-learning-2026-12-05.json): probability changed from `0.475082` to `0.4813115` after a verified successful outcome; delta `+0.0062295`.
- This is heuristic confidence weighting, not a calibrated probability or causal estimate.

## Browser verification

Using Vite and the API locally, the browser smoke test verified:

- Incident selection and AI analysis
- `Local NLI online` state after model-backed analysis
- Command center confidence, uncertainty, policy, missing evidence, contradictions, and human feedback controls
- Custom evidence entry as unverified local-reviewer input
- Evidence graph with typed conflict edges
- Counterfactual evidence removal view
- Diagnostics view with actual provider/load/latency/token values

The observed Vite URL was `http://localhost:5174/` because another local process already occupied 5173. A clean launch uses the commands below and normally serves Vite on 5173.

## Commands

```powershell
npm.cmd install
npm.cmd run check
npm.cmd test
npm.cmd run build
npm.cmd run build:web
npm.cmd run dev
```

In a second terminal:

```powershell
npm.cmd run dev:web
```

API: `http://127.0.0.1:8787/api/health`  
Dashboard: `http://localhost:5173/` (or the next available Vite port)

## Remaining limitations

- The model identifier is still `@main`; production release should pin an immutable upstream revision and checksum policy.
- The benchmark is synthetic and template-based. Its perfect class accuracy should not be presented as production performance.
- Contradiction precision is intentionally modest because the model flags some unrelated or action-hypothesis pairs; evidence-pair scope filtering reduces this but does not replace calibration.
- Persistent storage is local SQLite; no external notarization or multi-user conflict resolution is implemented.
- Browser validation covered the primary workflows but not a full device matrix or accessibility audit.
