# Phase 3 verification report

Run date: December 5, 2026. No credentials, publication, or submission was performed.

## Commands and evidence

| Command | Result |
| --- | --- |
| `npm.cmd run check` | Passed TypeScript strict check. |
| `npm.cmd test` | 5 passed, 1 skipped. The skipped test is explicitly network/cache-dependent and runs with `SENTINEL_RUN_MODEL_TEST=1`. |
| `npm.cmd run build` | Passed production TypeScript build. |
| `npm.cmd run build:web` | Passed Vite production build; output is `dist/web`. |
| API smoke flow | Passed health, incident listing, analysis, graph generation, review, verified outcome, counterfactual replay, persistence diagnostics, and audit verification. Observed fallback-mode trace, 13 graph nodes, replay reduced evidence from 4 to 3, and a valid audit checkpoint. |
| `SENTINEL_DISABLE_MODEL=1 npm.cmd run benchmark` | Passed reproducible held-out benchmark; raw output is in [benchmark-fallback-2026-12-05.json](./artifacts/benchmark-fallback-2026-12-05.json). |

## Persistence

SQLite stores traces, audit events, checkpoints, outcomes, candidate reliability, and source reliability. The restart unit test reopens the database and verifies the stored trace, audit head, and checkpoint count. Set `SENTINEL_DATA_DIR` to keep application data in a chosen local directory; the default is `./data` and is ignored by Git.

## Model activation

The adapter now uses the correct paired sequence-classification path: `AutoTokenizer` with `text_pair`, followed by `AutoModelForSequenceClassification` with q8 ONNX weights. The label mapping is `0=ENTAILMENT`, `1=NEUTRAL`, `2=CONTRADICTION`. It records cache directory, load duration, provider, model mode, and load errors. A direct Transformers.js probe verified entailment and contradiction logits; the raw observations are in [model-backed-probe-2026-12-05.json](./artifacts/model-backed-probe-2026-12-05.json).

The current environment subsequently lost access to `huggingface.co`, and the stable LocalAppData cache was not populated by the direct probe. Therefore the production benchmark and ordinary test run remain explicitly fallback-mode. This is an environment/cache limitation, not a claim of model-backed benchmark performance. Run the opt-in model test after artifacts are cached:

```powershell
$env:SENTINEL_RUN_MODEL_TEST='1'
npm.cmd test
```

## Remaining limitations

- The model reference is `@main`; a release should pin an immutable model revision and checksum after the artifact is available.
- The held-out benchmark currently measures the explicit fallback path. It reports real latency, RSS, tokens, and safety metrics but must not be used as model performance evidence.
- Freshness windows, calibrated source corroboration, outcome correction replay, persistent incident ingestion, and browser/device QA remain follow-up work.
- SQLite persistence is local and does not provide multi-user concurrency or external notarization. Hash chaining detects changes relative to the stored checkpoint; a privileged actor able to rewrite both is outside the prototype guarantee.
