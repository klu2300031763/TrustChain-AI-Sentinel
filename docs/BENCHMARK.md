# Benchmark report

Run with:

```powershell
$env:BENCHMARK_VARIANT='trustchain-synthetic-phase5'
$env:BENCHMARK_OUT='artifacts/benchmark-phase5-model-backed.json'
npm.cmd run benchmark
```

The model-backed Phase 5 artifact reports 48 held-out cases, balanced 16/16/16. Self-auditing macro F1 is `1.000`; contradiction precision/recall/F1 are `0.500/1.000/0.667`; escalation rate is `33.3%`; safe approval coverage is `100%`; unsafe approval rate is `0%`. Model latency p50/p95, end-to-end latency p50/p95, tokens, RSS, per-class metrics, confusion matrix, calibration metrics, and audit verification are in the JSON artifact.

These are synthetic-template measurements and must not be represented as production generalization. The original Phase 4 artifacts remain preserved.
