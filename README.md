# TrustChain AI: Sentinel

Local CPU-first prototype for SNH-AI-05: a self-auditing enterprise IT incident decision engine.

## Run locally

```powershell
npm.cmd install
npm.cmd run check
npm.cmd test
npm.cmd run build
$env:SENTINEL_DISABLE_MODEL='1' # optional: force explicit deterministic fallback
npm.cmd run dev
```

Open `http://127.0.0.1:8787/api/health` to check the API. In a second terminal run `npm.cmd run dev:web` and open the Vite URL (the dashboard defaults to the API at `127.0.0.1:8787`; override with `VITE_API_BASE` if needed).

## Model mode

The engine uses paired sequence classification with `Xenova/distilbert-base-uncased-mnli` through Transformers.js and records `transformers.js` in a trace when it succeeds. On first model-backed use, internet access is required; artifacts are cached under `%LOCALAPPDATA%\TrustChain-AI\models` (or `SENTINEL_MODEL_CACHE`). If loading fails, the trace records the error and is marked `review-required`; it does not masquerade as model-backed output. Set `SENTINEL_DISABLE_MODEL=1` to explicitly exercise the deterministic lexical fallback. No paid API or credential is required.

To run the opt-in model test after the cache is available:

```powershell
$env:SENTINEL_RUN_MODEL_TEST='1'
npm.cmd test
```

## Demonstration workflow

1. `GET /api/incidents` lists original, clearly labeled synthetic incidents.
2. `POST /api/incidents/:id/analyze` creates a new immutable analysis snapshot.
3. Inspect `graph`, `relations`, `policy`, `missing`, `telemetry`, and `auditHead` in the response.
4. `POST /api/traces/:id/replay` with `{"omitEvidenceId":"ev-4"}` runs counterfactual evidence removal.
5. Record reviewer disposition with `/review`, then a verified post-decision outcome with `/outcome`.
6. Inspect `/api/audit` and `/api/stats` for chain verification and adaptive reliability cohorts.
7. Inspect `/api/model` and `/api/persistence` for model/cache diagnostics and the SQLite checkpoint.

All actions are advisory. No production actuator or external incident system is connected.

## Honest measurement status

`npm.cmd run benchmark` executes the same production engine on 60 synthetic scenarios (12 calibration, 48 held-out) and prints class metrics, confusion matrices, contradiction metrics, measured latency, input-token counts, RSS memory, evidence-pair counts, and audit verification. The checked-in [model-backed artifact](./artifacts/benchmark-model-backed.json) was produced from the verified local ONNX cache; the [fallback artifact](./artifacts/benchmark-fallback-2026-12-05.json) is explicitly labeled and must not be interpreted as model performance.
