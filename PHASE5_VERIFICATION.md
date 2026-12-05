# Phase 5 verification

Run date: December 5, 2026. No publication, upload, or submission was performed.

## Checkpoint

The verified Phase 4 baseline was committed locally before Phase 5 changes: `7215999 chore: phase 4 verified baseline checkpoint`.

## Hybrid contradiction verification

The engine now applies evidence scope and two-hour temporal filtering, lexical relevance, independent status/negation/numeric consistency, and genuine paired NLI. Relations are classified as confirmed, possible, supporting, or unrelated. Only confirmed conflicts create `conflicts` graph edges; possible conflicts remain visible without forcing a contradiction metric. Thresholds are environment-configurable and reported from calibration execution.

The fresh `trustchain-synthetic-phase5` run used 12 calibration and 48 untouched held-out cases. Model-backed held-out contradiction precision/recall/F1 were `0.500/1.000/0.667`, compared with the preserved Phase 4 model artifact `0.250/1.000/0.400`. The improvement is reported without modifying the original labels or artifact. Safe approval coverage remained `100%`; unsafe approval rate remained `0%`.

Raw artifact: [`artifacts/benchmark-phase5-model-backed.json`](./artifacts/benchmark-phase5-model-backed.json). Fallback comparison: [`artifacts/benchmark-phase5-fallback.json`](./artifacts/benchmark-phase5-fallback.json).

## Demonstration scenarios

- **A — Cache warm-up · safe verified action:** consistent verified evidence produces APPROVE.
- **B — Search indexing delay · conflicting reports:** same-scope operational and non-operational reports produce confirmed conflict and ESCALATE.
- **C — Unauthorized production change · policy reject:** deterministic authorization failure produces REJECT independent of model scores.

The feedback demonstration records a verified outcome, updates source/action reliability, and changes later heuristic confidence. Counterfactual replay removes or replaces evidence while retaining the original trace.

## Security and reliability review

- Zod validates incident/evidence/review/replay/outcome payloads and bounds text/count fields.
- React rendering escapes untrusted evidence text; no HTML injection path is used.
- Duplicate outcomes are prevented by a unique SQLite index and API 409 response.
- Audit tampering is detected by SHA-256 payload and previous-hash verification; this is tamper-evident, not tamper-proof.
- Restart checkpoint validation passed in the automated suite.
- The local CORS policy is intentionally permissive for the localhost prototype and is not an enterprise deployment security boundary.
- `npm audit --omit=dev --audit-level=high` reports four high-severity transitive advisories in `sharp`, `tar`, and `zod`; automatic fixes would introduce breaking upgrades, so they remain disclosed and unforced.
- No credentials, personal email, local SQLite data, or model cache is intended for public source control.

## Automated verification

- `npm.cmd run check` — passed
- `npm.cmd test` — 8 passed, 1 intentionally skipped without the opt-in model flag
- `$env:SENTINEL_RUN_MODEL_TEST='1'; npm.cmd test` — model-backed inference test passed with all 9 tests passing
- `npm.cmd run build` — passed
- `npm.cmd run build:web` — passed
- Browser smoke — local model status, Scenario A/B/C selection, graph, contradiction explanation, counterfactual, review/outcome, diagnostics, and audit views exercised.

## Representative model-backed metrics

- Model/provider: `Xenova/distilbert-base-uncased-mnli@main`, Transformers.js, ONNX Runtime CPU
- Held-out decisions: macro F1 `1.000`; 16/16/16 confusion matrix diagonal
- Input tokens: `7,544`; generated output tokens: N/A for encoder classification
- Model latency p50/p95: `19.835 / 43.566 ms`
- End-to-end latency p50/p95: `77.437 / 130.827 ms`
- RSS: `258.621 MiB`
- GPU/VRAM: not applicable; CPU-only execution
- Audit: valid; 60 calibration/evaluation traces in the fresh benchmark ledger

## Remaining limitations

The model revision is still requested as `main`, the benchmark is synthetic/template-based, general-purpose MNLI is not incident-domain fine-tuned, and local SQLite has no external notarization or multi-user conflict resolution. Accessibility/device-matrix testing remains limited to the primary local browser workflow.
